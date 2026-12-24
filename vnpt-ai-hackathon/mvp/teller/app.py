"""Innate AI teller, round-2 MVP API. Run from this folder:
  PYTHONPATH=../../backend uv run uvicorn teller.app:app --port 8100
Demo money only: nothing here moves real funds. Separate from the live Innate API and its database."""
import hashlib
import hmac
import json
import logging
import os
import secrets
import time
import uuid
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.schemas import PinTap
from app.scoring import challenge, owner, typing_rhythm

from . import assistant, budget, dialogue, router, vnpt
from .store import Store, now

log = logging.getLogger("teller")
STAFF_KEY = os.environ.get("TELLER_STAFF_KEY") or secrets.token_urlsafe(9)
if not os.environ.get("TELLER_STAFF_KEY"):
    print(f"[teller] TELLER_STAFF_KEY not set, staff key for this run: {STAFF_KEY}", flush=True)
ENROLL_N, PIN_FAILS, FACE_TRIES, OTP_TRIES, MAX_PHOTO = 3, 5, 2, 3, 3_000_000
FACE_SCANS = 3  # the wallet app falls back to the PIN after this many failed scans at sign-in
COPY_TRIES = 2  # sentences shown at the door. Only an unreadable copy earns the second one: a wrong rhythm goes to staff at once
SESSION_S = 1800  # the door's score is not carried for longer than this
app = FastAPI(title="Innate AI teller (MVP)")
store = Store()


def _hash(pin: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(8)
    return salt + "$" + hashlib.scrypt(pin.encode(), salt=salt.encode(), n=2**14, r=8, p=1).hex()


def _pin_ok(pin: str, h: str | None) -> bool:
    return bool(h) and hmac.compare_digest(_hash(pin, h.split("$")[0]), h)


def staff(x_staff_key: str = Header(default="")) -> str:
    if not hmac.compare_digest(x_staff_key.encode(), STAFF_KEY.encode()):
        raise HTTPException(401, "staff key required")
    return "staff"


class Taps(BaseModel):
    taps: list[PinTap] = Field(min_length=6, max_length=6)

    def raw(self) -> dict:
        return {"pin_taps": [t.model_dump() for t in self.taps], "swipes": [], "screens": [], "fields": []}

    def pin(self) -> str:
        return "".join(t.key for t in sorted(self.taps, key=lambda t: t.t_down))


class KeyEvent(BaseModel):
    t: float = Field(ge=0, allow_inf_nan=False)
    kind: Literal["key", "delete"]


class CopyIn(BaseModel):
    """A copied sentence. The text is compared and dropped; only the rhythm features stay."""
    text: str = Field(max_length=200)
    events: list[KeyEvent] = Field(max_length=400)


class TransferIn(BaseModel):
    session: str = Field(max_length=64)
    amount: int = Field(gt=0, le=2_000_000_000)
    recipient: str = Field(min_length=2, max_length=60)
    remote_control: bool = False
    call_active: bool = False
    recipient_flagged: bool = False
    pause_ms: float = Field(default=0, ge=0, allow_inf_nan=False)  # time on the last screen before confirming


class OtpIn(BaseModel):
    code: str = Field(pattern=r"^\d{6}$")


class SigninIn(Taps):
    face_failed: int = Field(default=3, ge=FACE_SCANS, le=20)  # reported by the wallet app, which runs the scans
    remote_control: bool = False


class AnswerIn(BaseModel):
    option: str | None = Field(default=None, max_length=30)
    text: str | None = Field(default=None, max_length=300)


class VerdictIn(BaseModel):
    verdict: Literal["fraud", "genuine", "unclear"]
    release: bool = False
    note: str = Field(default="", max_length=1000)


class AskIn(BaseModel):
    q: str = Field(min_length=3, max_length=300)


def _customer(cid: str) -> dict:
    c = store.one("select * from customers where id=?", cid)
    if not c:
        raise HTTPException(404, "customer not found")
    return c


def _transfer(tid: str) -> dict:
    t = store.one("select * from transfers where id=?", tid)
    if not t:
        raise HTTPException(404, "transfer not found")
    return {**t, "decision": json.loads(t["decision"]), "dialogue": json.loads(t["dialogue"]) if t["dialogue"] else None}


def _set(t: dict, status: str, **extra) -> dict:
    store.run("update transfers set status=? where id=?", status, t["id"])
    store.audit("system", "transfer_status", t["id"], status=status, **extra)
    return _view(t["id"])


def _view(tid: str) -> dict:
    """What the customer's phone may see: the next step, never the scores or the suspicion."""
    t = _transfer(tid)
    out = {"id": tid, "status": t["status"], "amount": t["amount"], "recipient": t["recipient"]}
    if t["status"] == "dialogue":
        d = t["dialogue"]
        out |= {"opening": dialogue.SCRIPT["opening"] if not d["answers"] else None, "question": dialogue.public(d["at"]), "retry": bool(d["unclear"])}
    elif t["status"] == "face":
        out["tries_left"] = FACE_TRIES - t["face_tries"]
    elif t["status"] == "otp":
        out |= {"tries_left": OTP_TRIES - t["otp_tries"], "demo_otp": t["otp"]}  # demo only: a real wallet sends it by SMS or Smart OTP
    return out


def _photo(f: UploadFile) -> bytes:
    b = f.file.read(MAX_PHOTO + 1)
    if len(b) > MAX_PHOTO or not (b[:3] == b"\xff\xd8\xff" or b[:8] == b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(400, "photo must be JPEG or PNG, at most 3 MB")
    return b


# --- customer ---------------------------------------------------------------------------------------------------------
@app.get("/api/status")
def status():
    return {"modes": vnpt.modes(), "budgets": {"door": budget.DOOR_BUDGET, "vault_large_new": budget.VAULT_BUDGET}, "calibration": budget.TABLE["source"], "high_value": router.HIGH_VALUE}


@app.post("/api/customers")
def create_customer(name: str = Form(min_length=2, max_length=60), consent: bool = Form(), photo: UploadFile | None = File(default=None)):
    if not consent:
        raise HTTPException(400, "consent is required")
    cid = "KH-" + uuid.uuid4().hex[:12]
    store.run("insert into customers(id,name,photo,created) values(?,?,?,?)", cid, name, _photo(photo) if photo else None, now())
    store.audit("customer", "created", cid, photo=bool(photo))
    return {"id": cid, "needed": ENROLL_N}


def _sentence(old: str | None = None) -> str:
    return secrets.choice([x for x in challenge.PHRASES if x != old])


@app.post("/api/customers/{cid}/enroll")
def enroll(cid: str, body: Taps):
    """Three entries of the same PIN build the rhythm template. Only features are stored."""
    with store.lock:
        c = _customer(cid)
        if c["template"]:
            raise HTTPException(409, "already enrolled")
        if c["pin_hash"] and not _pin_ok(body.pin(), c["pin_hash"]):
            raise HTTPException(403, "PIN differs from the first entry")
        feats = json.loads(c["features"]) + [router.features.extract(body.raw())]
        tpl = owner.build_template(feats) if len(feats) >= ENROLL_N else None
        store.run("update customers set pin_hash=?, features=?, template=? where id=?", c["pin_hash"] or _hash(body.pin()), json.dumps(feats),
                  json.dumps(tpl) if tpl else None, cid)
        return {"enrolled": len(feats), "needed": ENROLL_N, "ready": tpl is not None}


@app.get("/api/customers/{cid}/sentence")
def sentence(cid: str):
    """The next sentence to copy while setting up. Three of them build the typing profile used at the door."""
    with store.lock:
        c = _customer(cid)
        n = len(json.loads(c["sentences"]))
        if n >= typing_rhythm.ENROLL_N:
            raise HTTPException(409, "already enrolled")
        phrase = _sentence(c["phrase"])
        store.run("update customers set phrase=? where id=?", phrase, cid)
        return {"phrase": phrase, "enrolled": n, "needed": typing_rhythm.ENROLL_N}


def _copied(body: CopyIn, phrase: str) -> list[float] | None:
    """Rhythm features, or None when the copy cannot be read: another text, or too few keys (paste, suggestions)."""
    return typing_rhythm.features([e.model_dump() for e in body.events]) if typing_rhythm.text_matches(body.text, phrase) else None


@app.post("/api/customers/{cid}/sentence")
def enroll_sentence(cid: str, body: CopyIn):
    with store.lock:
        c = _customer(cid)
        done = json.loads(c["sentences"])
        if not c["phrase"] or len(done) >= typing_rhythm.ENROLL_N:
            raise HTTPException(409, "no open sentence")
        f = _copied(body, c["phrase"])
        if f is None:
            raise HTTPException(422, "unreadable copy")
        done.append(f)
        store.run("update customers set sentences=? where id=?", json.dumps(done), cid)
        return {"enrolled": len(done), "needed": typing_rhythm.ENROLL_N, "ready": len(done) >= typing_rhythm.ENROLL_N}


# --- the door ---------------------------------------------------------------------------------------------------------
def _right_pin(cid: str, body: Taps) -> dict:
    """The customer, if the PIN is right."""
    c = _customer(cid)
    if not c["template"]:
        raise HTTPException(409, "rhythm not set up")
    if c["locked"]:
        raise HTTPException(423, "locked")
    if not _pin_ok(body.pin(), c["pin_hash"]):
        n = c["failed"] + 1
        store.run("update customers set failed=?, locked=? where id=?", n, int(n >= PIN_FAILS), cid)
        store.audit("customer", "wrong_pin", cid, failed=n)
        raise HTTPException(423 if n >= PIN_FAILS else 403, "locked" if n >= PIN_FAILS else "wrong PIN")
    store.run("update customers set failed=0 where id=?", cid)
    return c


def _suspect(cid: str, level: int) -> None:
    """1 = once suspected: the vault asks for a live face. 2 = only staff let the PIN in. Never lowered here."""
    store.run("update customers set suspect=max(suspect, ?) where id=?", level, cid)


def _open_session(cid: str, how: str, access: str, d: dict | None, phrase: str | None = None) -> dict:
    sid = secrets.token_urlsafe(24)
    store.run("insert into sessions(id,customer_id,how,access,decision,phrase,created,started) values(?,?,?,?,?,?,?,?)", sid, cid, how, access,
              json.dumps(d) if d else None, phrase, now(), time.time())
    return {"session": sid, "access": access, **({"phrase": phrase} if phrase else {})}


@app.post("/api/customers/{cid}/signin/face")
def signin_face(cid: str):
    """The wallet app says its own face scan matched. In, with no rhythm score; an earlier suspicion stays until a live face or staff clears it."""
    with store.lock:
        c = _customer(cid)
        if not c["template"]:
            raise HTTPException(409, "rhythm not set up")
        if c["locked"]:
            raise HTTPException(423, "locked")
        store.audit("system", "signin", cid, how="face", access="open")
        return _open_session(cid, "face", "open", None)


@app.post("/api/customers/{cid}/signin")
def signin(cid: str, body: SigninIn):
    """Three face scans failed and the app fell back to the PIN: score that entry once and keep the score with the session."""
    with store.lock:
        c = _right_pin(cid, body)
        s = router.score(body.raw(), json.loads(c["template"]), json.loads(c["features"]))
        d = router.door(s, body.remote_control)
        # Every entry joins the replay history (last 50), also the stopped ones: a bot may replay those too
        store.run("update customers set features=? where id=?", json.dumps((json.loads(c["features"]) + [s["features"]])[-50:]), cid)
        access = {"machine": "stopped", "other_person": "copy"}.get(d.cause, "open")
        if access != "stopped" and (c["suspect"] > 1 or access == "copy" and len(json.loads(c["sentences"])) < typing_rhythm.ENROLL_N):
            access = "staff"  # an earlier failure at the door, or no typing profile to compare with
        store.audit("system", "signin", cid, how="pin", access=access, face_failed=body.face_failed, **d.dict())
        if access != "open":
            _suspect(cid, 1 if access == "copy" else 2)
        if access in ("stopped", "staff"):
            store.open_case(None, cid, "machine" if access == "stopped" else "other_person")
        return _open_session(cid, "pin", access, d.dict(), _sentence() if access == "copy" else None)


@app.post("/api/sessions/{sid}/copy")
def copy(sid: str, body: CopyIn):
    """The copied sentence: right text and right rhythm open the wallet, still marked "once suspected"."""
    with store.lock:
        x = _session(sid, "copy")
        c = _customer(x["customer_id"])
        f, dist = _copied(body, x["phrase"]), None
        if f is not None:
            dist = typing_rhythm.distance(f, *typing_rhythm.profile(json.loads(c["sentences"])))
        elif x["copy_tries"] + 1 < COPY_TRIES:
            phrase = _sentence(x["phrase"])
            store.run("update sessions set phrase=?, copy_tries=copy_tries+1 where id=?", phrase, sid)
            store.audit("system", "copied", c["id"], result="unreadable")
            return {"access": "copy", "phrase": phrase, "retry": True}
        ok = dist is not None and dist <= typing_rhythm.MAX_DIST
        store.run("update sessions set access=? where id=?", "open" if ok else "staff", sid)
        store.audit("system", "copied", c["id"], result="match" if ok else "unreadable" if dist is None else "different", distance=dist and round(dist, 3))
        if not ok:
            _suspect(c["id"], 2)
            store.open_case(None, c["id"], "other_person")
        return {"access": "open" if ok else "staff"}


def _session(sid: str, access: str) -> dict:
    x = store.one("select * from sessions where id=?", sid)
    if not x or time.time() - x["started"] > SESSION_S:
        raise HTTPException(401, "sign in again")
    if x["access"] != access:
        raise HTTPException(403, "not allowed in this session")
    return x


# --- the vault --------------------------------------------------------------------------------------------------------
@app.post("/api/transfers")
def transfer(body: TransferIn):
    """No PIN here: the door's score, carried by the session, meets the context sent by the app."""
    with store.lock:
        x = _session(body.session, "open")
        c = _customer(x["customer_id"])
        cid, recipient = c["id"], " ".join(body.recipient.split())
        new = store.one("select 1 from transfers where customer_id=? and recipient=? and status='done'", cid, recipient) is None
        at_door = json.loads(x["decision"]) if x["decision"] and not x["cleared"] else None
        d = router.vault(at_door, c["suspect"] > 0, body.amount, new, router.Signals(body.remote_control, body.call_active, body.recipient_flagged, body.pause_ms))
        tid = uuid.uuid4().hex
        store.run("insert into transfers(id,customer_id,amount,recipient,status,decision,dialogue,created,otp) values(?,?,?,?,?,?,?,?,?)", tid, cid, body.amount,
                  recipient, "new", json.dumps(d.dict()), json.dumps(dialogue.start()) if d.cause == "coached" else None, now(), f"{secrets.randbelow(10**6):06}")
        store.audit("system", "scored", tid, signin=x["how"], **d.dict())
        t = _transfer(tid)
        if d.check == "otp":
            return _set(t, "otp")
        store.open_case(tid, cid, d.cause)
        if d.check == "face" and not c["photo"]:
            return _set(t, "staff", why="no_enrolment_photo")
        return _set(t, {"face": "face", "dialogue": "dialogue", "other_channel": "held"}[d.check])


@app.post("/api/transfers/{tid}/otp")
def otp(tid: str, body: OtpIn):
    """The wallet's own one-time code, played by the demo. Innate does not replace it."""
    with store.lock:
        t = _transfer(tid)
        if t["status"] != "otp":
            raise HTTPException(409, "not waiting for a code")
        if hmac.compare_digest(body.code, t["otp"]):
            return _set(t, "done")
        store.run("update transfers set otp_tries=otp_tries+1 where id=?", tid)
        return _view(tid) if t["otp_tries"] + 1 < OTP_TRIES else _set(t, "cancelled", by="wrong_otp")


@app.get("/api/transfers/{tid}")
def get_transfer(tid: str):
    return _view(tid)


def _clear(cid: str) -> None:
    """A live face or staff confirmed the owner: the suspicion goes, and the open session stops carrying the door's score."""
    store.run("update customers set suspect=0 where id=?", cid)
    store.run("update sessions set cleared=1 where customer_id=?", cid)


@app.post("/api/transfers/{tid}/face")
def face(tid: str, photo: UploadFile = File(), simulate: str = Form(default="match")):
    with store.lock:  # shortcut: the demo serialises requests, VNPT calls included; use a job queue before any pilot
        t = _transfer(tid)
        if t["status"] != "face":
            raise HTTPException(409, "not waiting for a face")
        c, d = _customer(t["customer_id"]), t["decision"]
        try:
            r = vnpt.face_check(c["id"], c["photo"], _photo(photo), simulate)
        except vnpt.Unavailable as e:
            store.audit("vnpt", "face_unavailable", tid, error=str(e))
            return _set(t, "staff", why="ekyc_unavailable")  # an outage is never a pass
        store.audit("vnpt", "face", tid, **r)
        if r["result"] == "match":
            _clear(c["id"])
            if d["coached"]:  # the right face does not rule out coaching
                store.run("update transfers set dialogue=? where id=?", json.dumps(dialogue.start()), tid)
                return _set(t, "dialogue")
            return _set(t, "done")
        store.run("update transfers set face_tries=face_tries+1 where id=?", tid)
        return _view(tid) if t["face_tries"] + 1 < FACE_TRIES else _set(t, "staff", why=r["result"])


@app.post("/api/transfers/{tid}/answer")
def answer(tid: str, body: AnswerIn):
    with store.lock:
        t = _transfer(tid)
        if t["status"] != "dialogue":
            raise HTTPException(409, "no open question")
        st = dialogue.answer(t["dialogue"], body.option, body.text)
        store.run("update transfers set dialogue=? where id=?", json.dumps(st), tid)
        store.audit("customer", "answer", tid, **st["answers"][-1])  # the option, never the free text
        if not st["outcome"]:
            return _view(tid)
        v = _set(t, {"clear": "otp", "wait": "waiting", "staff": "staff"}[st["outcome"]], flags=st["flags"])
        return {**v, "message": dialogue.SCRIPT["outcomes"][st["outcome"]]}


@app.post("/api/transfers/{tid}/cancel")
def cancel(tid: str):
    with store.lock:
        t = _transfer(tid)
        if t["status"] in ("done", "cancelled"):
            raise HTTPException(409, "already finished")
        return _set(t, "cancelled", by="customer")


@app.post("/api/customers/{cid}/recover")
def recover(cid: str, photo: UploadFile = File(), reset_pin: bool = Form(default=False), simulate: str = Form(default="match")):
    """Unlock or reset the PIN with a live face. No photo, no match or an outage: staff."""
    with store.lock:
        c = _customer(cid)
        shot = _photo(photo)
        result = "no_photo"
        if c["photo"]:
            try:
                result = vnpt.face_check(cid, c["photo"], shot, simulate)["result"]
            except vnpt.Unavailable:
                result = "unavailable"
        store.audit("vnpt", "recover", cid, result=result, reset_pin=reset_pin)
        if result != "match":
            store.open_case(None, cid, "recovery")
            return {"ok": False, "next": "staff"}
        store.run("update customers set failed=0, locked=0 where id=?", cid)
        _clear(cid)
        if reset_pin:
            store.run("update customers set pin_hash=null, template=null, features='[]' where id=?", cid)
        return {"ok": True, "next": "enroll" if reset_pin else "signin"}


@app.post("/api/speak")
def speak(tid: str = Form(max_length=64)):
    """Audio for the question on screen, only when the customer taps the speaker. The server picks the text, so this is no open TTS proxy."""
    t = _transfer(tid)
    if t["status"] != "dialogue":
        raise HTTPException(409, "no open question")
    text = dialogue.Q[t["dialogue"]["at"]]["text"]
    try:
        return {"text": text, "url": vnpt.speak(text)}
    except vnpt.Unavailable:
        return {"text": text, "url": None}


# --- staff ------------------------------------------------------------------------------------------------------------
PROCEDURE = {"machine": "QT-04", "other_person": "QT-05", "recovery": "QT-06", "coached": "QT-10"}
BY_ANSWER = {"purpose.authority": "QT-01", "purpose.invest": "QT-02", "purpose.person": "QT-03"}


@app.get("/api/cases")
def cases(who: str = Depends(staff)):
    return store.all("select c.*, t.amount, t.recipient, t.status as transfer_status, k.name from cases c left join transfers t on t.id=c.transfer_id "
                     "join customers k on k.id=c.customer_id order by c.status desc, c.created desc limit 200")


@app.get("/api/cases/{case_id}")
def case(case_id: str, who: str = Depends(staff)):
    c = store.one("select * from cases where id=?", case_id)
    if not c:
        raise HTTPException(404, "case not found")
    t = _transfer(c["transfer_id"]) if c["transfer_id"] else None
    code, talk = PROCEDURE[c["kind"]], []
    door = None if t else store.one("select decision from sessions where customer_id=? and access in ('stopped','staff') and created<=? order by created desc limit 1",
                                    c["customer_id"], c["closed"] or now())
    d = t["decision"] if t else json.loads(door["decision"]) if door and c["kind"] != "recovery" else None
    if t and t["decision"]["reasons"] == ["recipient_flagged"]: code = "QT-15"
    for a in (t["dialogue"] or {}).get("answers", []) if t else []:
        q = dialogue.Q[a["q"]]
        talk.append({"q": q["text"], "a": q["options"].get(a["option"], {}).get("text") or ("Xin gặp nhân viên" if a["option"] == "staff" else "Không rõ"), "by": a["by"]})
        code = BY_ANSWER.get(f"{a['q']}.{a['option']}", code)
    store.audit(who, "case_viewed", case_id)
    return {**c, "customer": _customer(c["customer_id"])["name"], "transfer": t and {k: t[k] for k in ("id", "amount", "recipient", "status", "created")},
            "decision": d, "reasons": [router.REASON_VI[r] for r in d["reasons"]] if d else [], "dialogue": talk,
            "procedure": next(d for d in assistant.DOCS if d["id"] == code),
            "timeline": store.all("select at, actor, event from audit where ref in (?,?) order by n", c["transfer_id"] or c["customer_id"], case_id)}


@app.post("/api/cases/{case_id}/verdict")
def verdict(case_id: str, body: VerdictIn, who: str = Depends(staff)):
    """A person closes the case. The verdict is the label for later training and calibration."""
    with store.lock:
        c = store.one("select * from cases where id=?", case_id)
        if not c:
            raise HTTPException(404, "case not found")
        if c["status"] != "open":
            raise HTTPException(409, "already closed")
        if body.release and body.verdict == "fraud":
            raise HTTPException(400, "a confirmed fraud cannot be released")
        t = _transfer(c["transfer_id"]) if c["transfer_id"] else None
        store.run("update cases set status='closed', verdict=?, note=?, closed=? where id=?", body.verdict, body.note, now(), case_id)
        store.audit(who, "verdict", case_id, verdict=body.verdict, release=body.release)
        if body.verdict == "genuine":  # staff have spoken to the owner
            _clear(c["customer_id"])
        if t and t["status"] not in ("done", "cancelled"):
            if body.release: _set(t, "done", by="staff")  # after the call to the registered number
            elif body.verdict == "fraud": _set(t, "cancelled", by="staff")
        return {"ok": True}


@app.post("/api/assistant")
def ask(body: AskIn, who: str = Depends(staff)):
    a = assistant.ask(body.q)
    store.audit(who, "asked", "assistant", found=a["found"], sources=[s["id"] for s in a["sources"]], by=a["by"])
    return a


@app.get("/api/labels")
def labels(who: str = Depends(staff)):
    """Closed cases as training labels: scores and verdict, no name, recipient or note."""
    out = []
    for c in store.all("select * from cases where status='closed' and transfer_id is not null"):
        d = _transfer(c["transfer_id"])["decision"]
        out.append({"case": c["id"], "verdict": c["verdict"], **{k: d[k] for k in ("cause", "risk", "threshold", "human", "owner", "group", "reasons")}})
    return out


@app.get("/api/audit/check")
def audit_check(who: str = Depends(staff)):
    return {"ok": store.audit_ok(), "rows": store.one("select count(*) n from audit")["n"]}


@app.get("/")
def page():
    return FileResponse(Path(__file__).parent / "static/index.html")
