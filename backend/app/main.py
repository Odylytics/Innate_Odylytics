import datetime as dt
import hashlib
import json
import os
import re
import secrets
import time
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request, Response, Security
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.security import APIKeyHeader
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import mailer, schemas
from .db import DATABASE_URL, Account, Base, ChallengeNonce, Participant, PhraseTyping, PinGuard, SessionLocal, TouchSession, User, engine
from .scoring import challenge, explain, features, fusion, human, human_model, owner, owner_model, replay, typing_rhythm

# preload both learned models at startup: avoids ~1 s on the first /score call (E26); if the library or file is missing, _load() falls back to the rules
human_model.loaded()
owner_model.loaded()

def _keys(var: str, default: str = "") -> list[str]:
    return [k.strip() for k in os.environ.get(var, default).split(",") if k.strip()]


# One key set per role: the SDK key sits in the web app (anyone can see it), so it must not open the dashboard or export.
# The ops/ml keys have no default: until configured, those routes stay closed.
# The SDK key defaults to "demo-key" only when running locally (SQLite); with a real DB and the variable unset, everything stays closed instead of opening with a public key.
SCOPE_KEYS = {
    "sdk": _keys("NHIP_API_KEYS", "demo-key" if DATABASE_URL.startswith("sqlite") else ""),  # submit sessions, rhythm enrollment, scoring
    "ops": _keys("NHIP_OPS_KEYS"),  # dashboard: list sessions, label them
    "ml": _keys("NHIP_ML_KEYS"),  # data export for model training
}
CORS_ORIGINS = os.environ.get("NHIP_CORS_ORIGINS", "*").split(",")
MIN_ENROLL = 3
MAX_ENROLL = 10  # open enrollment (keep_open) locks itself at this attempt
EXPORT_BYTE_BUDGET = 3 * 1024 * 1024  # each export page stops at ~3 MB of raw data: under Vercel's 4.5 MB response limit
UPDATE_MIN_OWNER = 0.8  # update the template only after a session that was allowed through with a high match score
UPDATE_MIN_HUMAN = 0.8
# Final-round stage demo (11/12): accounts whose email is listed here may open the hidden page #/finale, where the outcome of each
# transfer is scripted (first one allow, later ones step_up, the bot hold) and nothing is locked or learned.
# Default: the stage accounts (sign them up right after the deploy: sign-up does not verify the email).
# Admin accounts are never locked (a lock emails a code to a stage mailbox nobody may read during the pitch).
ADMIN_EMAILS = {e.lower() for e in _keys("NHIP_ADMIN_EMAILS", "finale@odylytics.com,finale2@odylytics.com")}
TYPING_MAX_TRIES = 1  # one sentence per step-up: a rhythm miss locks the transfers (01/12, was 2 sentences)
# English set-up sentences since 02/12; profiles copied in Vietnamese before ("enroll") no longer count, so those accounts copy 3 again
ENROL_PURPOSE = "enrol_en"
PIN_MAX_FAILS = 5  # wrong transfer PINs in a row before the PIN locks (the wallet's own authentication; Innate itself never locks)
OTP_TTL = dt.timedelta(minutes=5)  # Circular 50/2024 (SBV): transaction OTPs live 2-5 minutes
OTP_RESEND_S = 60
OTP_MAX_TRIES = 5  # wrong codes per OTP; then a new code must be requested
REPLAY_HISTORY = 50  # number of most recent sessions used for matching; FPR grows with the session count (E5: 4-digit PIN; E5b: real people, extrapolated ~3.0% at 50 with threshold 0.07)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(
    title="Innate API",
    version="0.1.0",
    description="Behavioral risk scoring for e-wallets. Click **Authorize** and enter the demo API key.",
    lifespan=lifespan,
)
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])


@app.middleware("http")
async def timing(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Process-Time-Ms"] = f"{(time.perf_counter() - start) * 1000:.1f}"
    return response


_api_key = APIKeyHeader(name="X-API-Key", auto_error=False)


def _match(key: str, keys: list[str]) -> bool:
    # compare bytes: compare_digest on a str with non-ASCII characters raises TypeError (500 instead of 401)
    return any(secrets.compare_digest(key.encode(), k.encode()) for k in keys)


def require(scope: str):
    def dep(key: str | None = Security(_api_key)) -> None:
        if key and _match(key, SCOPE_KEYS[scope]):
            return
        if key and any(_match(key, ks) for ks in SCOPE_KEYS.values()):
            raise HTTPException(403, f"API key lacks the '{scope}' scope for this operation")
        raise HTTPException(401, "Invalid API key")
    return Depends(dep)


SDK, OPS, ML = require("sdk"), require("ops"), require("ml")


def get_db():
    with SessionLocal() as db:
        yield db


def _get_session(db: Session, session_id: str) -> TouchSession:
    s = db.get(TouchSession, session_id)
    if s is None:
        raise HTTPException(404, "Session not found")
    return s


def _enrolled(db: Session, user_id: str) -> list[TouchSession]:
    return db.scalars(select(TouchSession).where(
        TouchSession.user_id == user_id, TouchSession.is_enrollment).order_by(TouchSession.created_at)).all()


def _enroll_closed(user: User) -> bool:
    # an old template without the "open" flag => treat as locked (keeps the 409 security fix)
    return user.template is not None and not user.template.get("open", False)


def _enroll_status(db: Session, user: User) -> dict:
    enrolled = _enrolled(db, user.id)
    return {"user_id": user.id, "enrolled_sessions": len(enrolled), "template_ready": user.template is not None,
            "enroll_open": not _enroll_closed(user), "consistency": owner.consistency([e.features for e in enrolled])}


@app.get("/", include_in_schema=False)
def root():
    """The web demo wallet is gone: the root page redirects to Swagger."""
    return RedirectResponse("/docs")


@app.get("/health", tags=["system"])
def health():
    # models: whether the learned models loaded (false = running on rules/distance only, e.g. lightgbm or libgomp missing on the server)
    # gates: whether the two gates of fusion.decide are on (NHIP_GATES)
    return {"status": "ok", "models": {"human": human_model.loaded(), "owner": owner_model.loaded()}, "gates": fusion.GATES}


v1 = APIRouter(prefix="/v1")


@v1.get("/challenge", tags=["sdk"], dependencies=[SDK])
def get_challenge(lang: Literal["vi", "en"] = "vi"):
    """Issue a challenge phrase + a signed token. The app shows the phrase, the user retypes it, and sends the events with `token` in fields[name=challenge].
    `lang=en`: an English sentence, used by the step-up typing check (E34: calibrated on English Aalto typing)."""
    return challenge.issue(lang=lang)


@v1.post("/participants", tags=["sdk"], dependencies=[SDK])
def register_participant(body: schemas.ParticipantIn, db: Session = Depends(get_db)):
    """Data-collection page: stores the volunteer's email + full name (write-only, no read route for the SDK key)."""
    p = db.get(Participant, body.participant_id)
    if p is None:
        db.add(Participant(id=body.participant_id, email=body.email, full_name=body.full_name))
    else:
        p.email, p.full_name = body.email, body.full_name
    db.commit()
    return {"participant_id": body.participant_id}


def _consume_challenge_tokens(db: Session, raw: dict) -> None:
    """Set `token_status` (ok | reused | expired | invalid) on each challenge token; a valid token can be used only ONCE."""
    for fl in raw.get("fields", []):
        if not fl.get("token"):
            continue
        p = challenge.parse(fl["token"])
        if p is None:
            fl["token_status"] = "invalid"
        elif p[1] < time.time():
            fl["token_status"] = "expired"
        else:
            try:
                with db.begin_nested():
                    db.add(ChallengeNonce(nonce=p[2]))
                fl["token_status"] = "ok"
            except IntegrityError:
                fl["token_status"] = "reused"


@v1.post("/sessions", response_model=schemas.SessionCreated, tags=["sdk"], dependencies=[SDK])
def create_session(body: schemas.SessionIn, db: Session = Depends(get_db)):
    """The SDK submits an interaction session (PIN taps, swipes, screen rhythm)."""
    raw = body.model_dump()
    _consume_challenge_tokens(db, raw)
    feats = features.extract(raw)
    if db.get(User, body.user_id) is None:
        try:
            with db.begin_nested():  # flush now so the users row exists before inserting sessions (foreign key)
                db.add(User(id=body.user_id))
        except IntegrityError:
            pass  # another request just created the same user
    sid = "s_" + secrets.token_hex(6)
    db.add(TouchSession(id=sid, user_id=body.user_id, device_id=body.device_id, raw=raw, features=feats))
    db.commit()
    return {"session_id": sid, "n_features": len(feats)}


def _hash_pw(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    h = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return f"scrypt${salt.hex()}${h.hex()}"


def _check_pw(password: str, stored: str) -> bool:
    _, salt, _ = stored.split("$")
    return secrets.compare_digest(_hash_pw(password, bytes.fromhex(salt)).encode(), stored.encode())


def _account_out(db: Session, a: Account) -> dict:
    g = db.get(PinGuard, a.user_id)
    return {**_enroll_status(db, db.get(User, a.user_id)), "email": a.email, "full_name": a.full_name,
            "pin_locked": g is not None and g.locked_at is not None, "pin_reset_required": _needs_pin_reset(g),
            "typing_enrolled": (n := min(len(_typing_samples(db, a.user_id)), typing_rhythm.ENROLL_N)), "has_typing": n >= typing_rhythm.ENROLL_N}


def _now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def _aware(d: dt.datetime) -> dt.datetime:
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)  # SQLite returns naive datetimes


def _account_of(db: Session, user_id: str) -> Account | None:
    return db.scalar(select(Account).where(Account.user_id == user_id))


def _is_admin(db: Session, user_id: str) -> bool:
    acct = _account_of(db, user_id)
    return acct is not None and acct.email.lower() in ADMIN_EMAILS


def _lockable(acct: Account | None) -> bool:
    return acct is not None and acct.email.lower() not in ADMIN_EMAILS


def _pin_digits(raw: dict) -> str | None:
    """The PIN as typed in a session (pin_taps[].key); None unless it is exactly 6 digits."""
    d = "".join(str(t.get("key", "")) for t in raw.get("pin_taps", []))
    return d if re.fullmatch(r"\d{6}", d) else None


def _setup_pin(db: Session, user_id: str) -> str | None:
    """The PIN of the earliest readable set-up entry (before 24/12 an entry with a stray extra tap could be saved)."""
    return next((d for s in _enrolled(db, user_id) if (d := _pin_digits(s.raw))), None)


def _guard(db: Session, user_id: str, lock: bool = False) -> PinGuard | None:
    """The account's PinGuard. First use creates it (hash only) from the PIN of its earliest readable enrollment entry, which also
    backfills accounts enrolled before this table existed. None when there is no usable enrollment entry yet."""
    q = select(PinGuard).where(PinGuard.user_id == user_id)
    g = db.scalar(q.with_for_update() if lock else q)
    if g is None:
        digits = _setup_pin(db, user_id)
        if digits is None:
            return None
        try:
            with db.begin_nested():
                db.add(PinGuard(user_id=user_id, pin_hash=_hash_pw(digits)))
        except IntegrityError:  # another request just created it
            pass
        g = db.scalar(q)
    return g


def _issue_otp(g: PinGuard, email: str, reason: str = "pin") -> bool:
    code = f"{secrets.randbelow(10**6):06d}"
    now = _now()
    g.otp_hash, g.otp_expires_at, g.otp_tries, g.otp_sent_at = _hash_pw(code), now + OTP_TTL, 0, now
    return mailer.send_otp(email, code, reason)


def _lock(g: PinGuard, email: str, reason: str) -> None:
    """The wallet's own policy, not an Innate decision: transfers stay locked until the code emailed to the owner is entered.
    reason: pin (5 wrong PINs) | hold (Innate recommended hold) | phrase (the typing rhythm missed at a step-up)."""
    g.locked_at = _now()
    _issue_otp(g, email, reason)  # if the email fails, the user can press "resend"


@v1.post("/accounts/signup", response_model=schemas.AccountOut, tags=["sdk"], dependencies=[SDK])
def signup(body: schemas.SignupIn, db: Session = Depends(get_db)):
    """Create a demo app account: one account per email. The app then enrolls the rhythm for the returned user_id."""
    if db.get(Account, body.email) is not None:
        raise HTTPException(409, "This email already has an account")
    uid = "acct_" + secrets.token_hex(6)
    db.add(User(id=uid))
    db.flush()  # the users row must exist before accounts' foreign key
    a = Account(email=body.email, user_id=uid, full_name=body.full_name, password_hash=_hash_pw(body.password))
    db.add(a)
    try:
        db.commit()
    except IntegrityError:  # another request just registered the same email
        db.rollback()
        raise HTTPException(409, "This email already has an account")
    return _account_out(db, a)


@v1.post("/accounts/login", response_model=schemas.AccountOut, tags=["sdk"], dependencies=[SDK])
def login(body: schemas.LoginIn, db: Session = Depends(get_db)):
    """Log in with email + password. A wrong email and a wrong password return the same error."""
    a = db.get(Account, body.email.strip().lower())
    if a is None or not _check_pw(body.password, a.password_hash):
        raise HTTPException(401, "Wrong email or password")
    g = db.get(PinGuard, a.user_id)
    if g is not None and not _lockable(a) and (g.locked_at is not None or g.failed):  # admins: clear a lock from before 11/12
        g.failed, g.locked_at, g.otp_hash, g.otp_expires_at, g.otp_tries = 0, None, None, None, 0
        db.commit()
    if g is None and _enroll_closed(db.get(User, a.user_id)) and _guard(db, a.user_id) is None:
        # no set-up entry holds a readable PIN, so no transfer could ever be verified: ask for the PIN set-up again
        _reset_pin(db, a.user_id, None)
    db.commit()
    return _account_out(db, a)


@v1.post("/users/{user_id}/enroll", response_model=schemas.EnrollOut, tags=["sdk"], dependencies=[SDK])
def enroll(user_id: str, body: schemas.EnrollIn, db: Session = Depends(get_db)):
    """Mark a session as a rhythm enrollment attempt. After 3 attempts the template is built and enrollment is locked,
    unless keep_open=true: then each attempt rebuilds the template, locked when /enroll/finish is called or MAX_ENROLL attempts are reached."""
    s = _get_session(db, body.session_id)
    if s.user_id != user_id:
        raise HTTPException(400, "This session does not belong to this user")
    if "pin_hold_0" not in s.features:
        raise HTTPException(400, "An enrollment session must contain PIN taps")
    user = db.get(User, user_id)
    if _enroll_closed(user):
        # stop an attacker from injecting their own rhythm into an existing template; re-enrollment must go through an authenticated reset flow
        raise HTTPException(409, "This account is already enrolled; no more enrollment entries can be added")
    if _account_of(db, user_id) is not None:
        # every set-up entry of an app account must be the PIN of the first one, also after the app was closed half-way
        d0, d = _setup_pin(db, user_id), _pin_digits(s.raw)
        if d is None:
            raise HTTPException(400, "pin_unreadable")
        if d0 and d != d0:
            raise HTTPException(400, "pin_mismatch")
    s.is_enrollment = True
    db.flush()
    enrolled = _enrolled(db, user_id)
    if len(enrolled) >= MIN_ENROLL:
        keep = body.keep_open and len(enrolled) < MAX_ENROLL
        user.template = {**owner.build_template([e.features for e in enrolled]), **({"open": True} if keep else {})}
    db.commit()
    return _enroll_status(db, user)


@v1.post("/users/{user_id}/enroll/finish", response_model=schemas.EnrollOut, tags=["sdk"], dependencies=[SDK])
def finish_enroll(user_id: str, db: Session = Depends(get_db)):
    """Lock open enrollment. Needs at least MIN_ENROLL attempts (a template exists)."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "User not found")
    if user.template is None:
        raise HTTPException(400, f"At least {MIN_ENROLL} enrollment entries are required")
    user.template = {k: v for k, v in user.template.items() if k != "open"}
    if _account_of(db, user_id) is not None:
        _guard(db, user_id)  # keep the hash of the PIN that was just set up
    db.commit()
    return _enroll_status(db, user)


@v1.post("/users/{user_id}/pin/verify", response_model=schemas.PinVerifyOut, tags=["sdk"], dependencies=[SDK])
def pin_verify(user_id: str, body: schemas.PinVerifyIn, db: Session = Depends(get_db)):
    """Check the PIN typed in a transfer session. A wrong PIN is stored for research (raw.pin_check.ok = false) but never scored;
    PIN_MAX_FAILS wrong in a row lock the PIN and email an unlock code. This is the wallet's own PIN authentication, not an Innate
    decision: Innate itself still only recommends allow | step_up | hold and never locks."""
    s = _get_session(db, body.session_id)
    if s.user_id != user_id or s.is_enrollment:
        raise HTTPException(400, "This session is not a transfer session of this user")
    acct = _account_of(db, user_id)
    if acct is None:
        raise HTTPException(404, "Account not found")
    g = _guard(db, user_id, lock=True)
    if g is None:
        raise HTTPException(409, "No PIN has been set up for this account")
    if g.locked_at is not None:
        raise HTTPException(423, "PIN locked")
    digits = _pin_digits(s.raw)
    ok = digits is not None and _check_pw(digits, g.pin_hash)
    s.raw = {**s.raw, "pin_check": {"ok": ok}}  # new dict so the JSON column change is detected
    if ok:
        g.failed = 0
    else:
        g.failed += 1 if _lockable(acct) else 0
        if g.failed >= PIN_MAX_FAILS:
            _lock(g, acct.email, "pin")
    db.commit()
    return {"ok": ok, "tries_left": max(PIN_MAX_FAILS - g.failed, 0), "locked": g.locked_at is not None}


def _typing_samples(db: Session, user_id: str) -> list[list[float]]:
    rows = db.scalars(select(PhraseTyping).where(PhraseTyping.user_id == user_id, PhraseTyping.purpose == ENROL_PURPOSE).order_by(PhraseTyping.id))
    return [f for f in (typing_rhythm.features(r.events) for r in rows) if f is not None]


def _take_challenge(db: Session, token: str, text: str) -> None:
    """The sentence the server showed: valid, not expired, typed right (else 400, the token stays usable), then used up (single use)."""
    p = challenge.parse(token)
    if p is None or p[1] < time.time():
        raise HTTPException(400, "challenge_expired")
    if not typing_rhythm.text_matches(text, p[0]):
        raise HTTPException(400, "text_mismatch")
    try:
        with db.begin_nested():
            db.add(ChallengeNonce(nonce=p[2]))
    except IntegrityError:
        raise HTTPException(409, "challenge_reused")


def _typed(events: list) -> list[dict]:
    # the character class is dropped: it is not needed for the rhythm
    return [{"t": e.t, "kind": e.kind, "n": e.n} for e in events]


@v1.post("/users/{user_id}/typing/enroll", response_model=schemas.TypingEnrollOut, tags=["sdk"], dependencies=[SDK])
def typing_enroll(user_id: str, body: schemas.TypingIn, db: Session = Depends(get_db)):
    """Set-up after the PIN rhythm: copy a sentence from GET /challenge; 3 sentences make the typing profile.
    400 detail: challenge_expired | text_mismatch | too_few_keys (type key by key, no suggestions). 409: profile already complete."""
    if _account_of(db, user_id) is None:
        raise HTTPException(404, "Account not found")
    have = len(_typing_samples(db, user_id))
    if have >= typing_rhythm.ENROLL_N:
        raise HTTPException(409, "typing_set")
    events = _typed(body.events)
    if typing_rhythm.features(events) is None:
        raise HTTPException(400, "too_few_keys")
    _take_challenge(db, body.token, body.text)
    db.add(PhraseTyping(user_id=user_id, purpose=ENROL_PURPOSE, events=events))
    db.commit()
    return {"enrolled": have + 1, "needed": typing_rhythm.ENROLL_N, "ready": have + 1 >= typing_rhythm.ENROLL_N}


@v1.get("/users/{user_id}/admin", include_in_schema=False, dependencies=[SDK])
def is_admin(user_id: str, db: Session = Depends(get_db)):
    """The hidden stage page (#/finale) opens only for accounts listed in NHIP_ADMIN_EMAILS."""
    return {"admin": _is_admin(db, user_id)}


@v1.post("/users/{user_id}/typing/verify", response_model=schemas.TypingVerifyOut, tags=["sdk"], dependencies=[SDK])
def typing_verify(user_id: str, body: schemas.TypingVerifyIn, db: Session = Depends(get_db)):
    """Step-up: copy a new sentence from GET /challenge; the rhythm is compared with the profile. Only for a scored `step_up` session of
    this account (a correct PIN came first). One sentence per step-up: a rhythm miss locks transfers and emails a code (TYPING_MAX_TRIES).
    Too few keys is a typing problem, not a miss: 400 too_few_keys, the user types it again.
    A wrongly typed sentence (400 text_mismatch) does not count as a try."""
    acct = _account_of(db, user_id)
    if acct is None:
        raise HTTPException(404, "Account not found")
    s = _get_session(db, body.session_id)
    if s.user_id != user_id or s.is_enrollment or s.action != "step_up":
        raise HTTPException(409, "This session is not waiting for a sentence")
    g = _guard(db, user_id, lock=True)
    if g is not None and g.locked_at is not None:
        raise HTTPException(423, "PIN locked")
    samples = _typing_samples(db, user_id)
    if len(samples) < typing_rhythm.ENROLL_N:
        raise HTTPException(409, "typing_not_set")
    events = _typed(body.events)
    f = typing_rhythm.features(events)
    if f is None:  # keyboard suggestions or paste: not a try, the token stays usable
        raise HTTPException(400, "too_few_keys")
    _take_challenge(db, body.token, body.text)
    dist = typing_rhythm.distance(f, *typing_rhythm.profile(samples))
    ok = dist <= typing_rhythm.MAX_DIST
    db.add(PhraseTyping(user_id=user_id, purpose="verify", session_id=s.id, ok=ok, events=events))
    db.flush()
    misses = db.scalar(select(func.count()).select_from(PhraseTyping).where(
        PhraseTyping.session_id == s.id, PhraseTyping.purpose == "verify", PhraseTyping.ok.is_(False)))
    scripted = (s.result or {}).get("scripted") is True  # stage demo: show the miss, never lock (the run is repeated)
    locked = not ok and misses >= TYPING_MAX_TRIES and g is not None and not scripted and _lockable(acct)
    if locked:
        _lock(g, acct.email, "phrase")
    db.commit()
    return {"ok": ok, "tries_left": max(TYPING_MAX_TRIES - misses, 0), "locked": locked,
            "reason": None if ok else "rhythm", "distance": round(dist, 3)}


@v1.post("/users/{user_id}/pin/otp/resend", tags=["sdk"], dependencies=[SDK])
def pin_otp_resend(user_id: str, db: Session = Depends(get_db)):
    """Send a new unlock code to the account email (locked PIN only, at most once per OTP_RESEND_S). Never returns the code or the email."""
    acct = _account_of(db, user_id)
    g = _guard(db, user_id, lock=True) if acct else None
    if g is None or g.locked_at is None:
        raise HTTPException(409, "PIN is not locked")
    if g.otp_sent_at and (_now() - _aware(g.otp_sent_at)).total_seconds() < OTP_RESEND_S:
        raise HTTPException(429, "Wait before asking for another code")
    sent = _issue_otp(g, acct.email)
    db.commit()
    return {"sent": sent, "resend_in_s": OTP_RESEND_S}


@v1.post("/users/{user_id}/pin/unlock", response_model=schemas.PinUnlockOut, tags=["sdk"], dependencies=[SDK])
def pin_unlock(user_id: str, body: schemas.PinUnlockIn, db: Session = Depends(get_db)):
    """Unlock with the emailed code. With reset_pin (forgotten PIN; required when the lock came from 5 wrong PINs, else 428
    pin_reset_required) the code also clears the PIN and its rhythm: the app then runs the PIN set-up again. 400 detail:
    otp_none | otp_expired | otp_wrong | otp_exhausted (then request a new code)."""
    g = _guard(db, user_id, lock=True) if _account_of(db, user_id) else None
    if g is None or g.locked_at is None:
        raise HTTPException(409, "PIN is not locked")
    if _needs_pin_reset(g) and not body.reset_pin:
        # 428, not 409: older app builds read any 409 here as "already unlocked" and let the user in while still locked
        raise HTTPException(428, "pin_reset_required")  # checked before the code, so no code try is used up
    if g.otp_hash is None:
        raise HTTPException(400, "otp_none")
    if _aware(g.otp_expires_at) < _now():
        raise HTTPException(400, "otp_expired")
    if _check_pw(body.code, g.otp_hash):
        if body.reset_pin:
            _reset_pin(db, user_id, g)
        else:
            g.failed, g.locked_at, g.otp_hash, g.otp_expires_at, g.otp_tries = 0, None, None, None, 0
        db.commit()
        return {"ok": True, "tries_left": PIN_MAX_FAILS, "locked": False, "pin_reset": body.reset_pin}
    g.otp_tries += 1
    exhausted = g.otp_tries >= OTP_MAX_TRIES
    if exhausted:
        g.otp_hash = None
    db.commit()  # keep the count even though we raise
    raise HTTPException(400, "otp_exhausted" if exhausted else "otp_wrong")


def _needs_pin_reset(g: PinGuard | None) -> bool:
    # the lock came from wrong PINs (a hold or a typing lock leaves the counter below PIN_MAX_FAILS)
    return g is not None and g.locked_at is not None and g.failed >= PIN_MAX_FAILS


def _reset_pin(db: Session, user_id: str, g: PinGuard | None) -> None:
    """Forgotten PIN, after the emailed code: the old set-up entries stop counting (kept, marked), the rhythm template and the PIN
    hash go, so /enroll accepts a new PIN and _guard() later hashes it from the new first entry. The typing profile stays."""
    for s in _enrolled(db, user_id):
        s.is_enrollment = False
        s.raw = {**s.raw, "superseded_by_pin_reset": True}  # new dict so the JSON column change is detected
    db.get(User, user_id).template = None
    if g is not None:
        db.delete(g)


@v1.get("/users/{user_id}", response_model=schemas.UserOut, tags=["sdk"], dependencies=[SDK])
def get_user(user_id: str, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "User not found")
    return {**_enroll_status(db, user), "template_updates": (user.template or {}).get("updates", 0)}


@v1.post("/sessions/{session_id}/score", response_model=schemas.ScoreOut, tags=["sdk"], dependencies=[SDK])
def score_session(session_id: str, ctx: schemas.ScoreContext, db: Session = Depends(get_db)):
    """Score the session at the transaction confirmation step. The system only recommends; it never locks the account itself."""
    s = _get_session(db, session_id)
    if not s.is_enrollment and _account_of(db, s.user_id) is not None:
        # app accounts: the transfer PIN must have been checked OK (/pin/verify), and the PIN must not be locked
        g = _guard(db, s.user_id)
        if g is not None and g.locked_at is not None:
            raise HTTPException(423, "PIN locked")
        if (s.raw.get("pin_check") or {}).get("ok") is not True:
            raise HTTPException(409, "The PIN of this session has not been verified")
    if ctx.script is not None and not _is_admin(db, s.user_id):
        raise HTTPException(403, "Not allowed")
    return _score(db, s, ctx, force=ctx.script)


def _score(db: Session, s: TouchSession, ctx: schemas.ScoreContext, simulate: bool = False, force: str | None = None) -> dict:
    """Score a session with the live models. simulate (the demo bot): the same decision, but nothing is locked, emailed or learned.
    force (admin stage demo only): the models still run, but the action is replaced by `force`; nothing is locked or learned."""
    user = db.get(User, s.user_id)
    tpl = user.template
    feats = s.features

    h, bot_reasons = human.score(feats)
    # learned model (optional): replaces the rule only when the rule lacks data, otherwise take the more pessimistic score
    p = human_model.predict(s.raw)
    if p is not None:
        h = p if bot_reasons == ["insufficient_data"] else min(h, p)
        if p < 0.5 and not [r for r in bot_reasons if r in explain._BOT_VI]:
            bot_reasons = [*bot_reasons, "ml_bot_pattern"]
    # replay: nearly identical to an old session of this same account (a real person does not repeat the rhythm)
    past = db.scalars(select(TouchSession.features).where(
        TouchSession.user_id == s.user_id, TouchSession.id != s.id)
        .order_by(TouchSession.created_at.desc()).limit(REPLAY_HISTORY)).all()
    if replay.is_replay(feats, past):
        h, bot_reasons = min(h, 0.1), [*bot_reasons, "replayed_session"]
    o, z = owner.score(feats, tpl) if tpl else (None, {})
    if o:  # learned model (optional) replaces the distance score when applicable; o == 0 means missing PIN evidence: keep it as is
        m = owner_model.predict(z)
        o = o if m is None else m
    history = [c["amount"] for c in db.scalars(select(TouchSession.context).where(
        TouchSession.user_id == s.user_id, TouchSession.action == "allow",
        TouchSession.id != s.id)).all() if c]
    amt = fusion.amount_anomaly(ctx.amount, history)
    risk, action, _ = fusion.fuse(h, o, ctx.recipient_is_new, amt)
    if force is not None:
        action, simulate = force, True  # scripted: no lock, no email, no template update
    reasons, text = explain.explain(h, bot_reasons, o, feats, tpl, z, ctx.recipient_is_new, amt, action)

    result = {
        "session_id": s.id,
        "human_score": round(h, 3),
        "owner_match": None if o is None else round(o, 3),
        "risk": {"allow": "low", "step_up": "medium", "hold": "high"}[action],
        "risk_score": round(risk, 3),
        "action": action,
        "reasons": reasons,
        "explanation_vi": text,
    }
    if force is not None:
        result["scripted"] = True

    if action == "hold" and not s.is_enrollment and not simulate:
        acct = _account_of(db, s.user_id)
        g = _guard(db, s.user_id, lock=True) if acct else None
        if g is not None and g.locked_at is None and _lockable(acct):  # app accounts (not admins): a hold locks transfers until the owner enters the emailed code
            _lock(g, acct.email, "hold")
            result["locked"] = True
    first_score = s.result is None
    s.context, s.result, s.risk, s.action = ctx.model_dump(), result, risk, action
    if (first_score and tpl and not s.is_enrollment and not simulate and action == "allow"
            and o is not None and o >= UPDATE_MIN_OWNER and h >= UPDATE_MIN_HUMAN):
        user.template = owner.update(tpl, feats)
    db.commit()
    return result


BOT_HOLD_MS, BOT_GAP_MS = 60.0, 180.0  # the demo bot: the same key time and gap for every digit, like a script


@v1.post("/users/{user_id}/simulate/bot", response_model=schemas.ScoreOut, tags=["sdk"], dependencies=[SDK])
def simulate_bot(user_id: str, script: bool = False, db: Session = Depends(get_db)):
    """Try it demo: a bot that KNOWS this account's PIN (as malware that read it) types it at a machine-steady beat, exactly on
    each key's centre of the owner's own keypad layout, for a 20,000,000 VND transfer to a new recipient. Scored by the live
    models like any session; nothing is locked, emailed or learned (raw.simulated = "bot"). 409 before the PIN rhythm is set up."""
    if _account_of(db, user_id) is None:
        raise HTTPException(404, "Account not found")
    if script and not _is_admin(db, user_id):
        raise HTTPException(403, "Not allowed")
    enrolled = _enrolled(db, user_id)
    digits = _pin_digits(enrolled[0].raw) if enrolled else None
    keys = {t["key"]: t for e in enrolled for t in e.raw.get("pin_taps", [])}  # where each key sits on this phone
    if db.get(User, user_id).template is None or digits is None or any(d not in keys for d in digits):
        raise HTTPException(409, "Set up the PIN rhythm first")
    taps = []
    for i, d in enumerate(digits):
        k, t = keys[d], i * (BOT_HOLD_MS + BOT_GAP_MS)
        taps.append({"key": d, "t_down": t, "t_up": t + BOT_HOLD_MS, "x": k["key_cx"], "y": k["key_cy"], "w": 1, "h": 1,
                     "key_cx": k["key_cx"], "key_cy": k["key_cy"], "key_w": k["key_w"], "key_h": k["key_h"]})
    raw = {**schemas.SessionIn(user_id=user_id, device_id="simulated-bot", pin_taps=taps).model_dump(), "simulated": "bot"}
    s = TouchSession(id="s_" + secrets.token_hex(6), user_id=user_id, device_id="simulated-bot", raw=raw, features=features.extract(raw))
    db.add(s)
    db.flush()
    return _score(db, s, schemas.ScoreContext(recipient_is_new=True, amount=20_000_000), simulate=True, force="hold" if script else None)


@v1.get("/sessions", response_model=list[schemas.SessionSummary], tags=["dashboard"], dependencies=[OPS])
def list_sessions(flagged: bool = True, limit: int = Query(50, ge=1, le=500), db: Session = Depends(get_db)):
    """Session list for the dashboard. flagged=true: only step_up/hold sessions."""
    # filter by action (string column): the JSON column stores None as 'null', so IS NOT NULL would not exclude unscored sessions
    q = select(TouchSession).where(TouchSession.action.is_not(None))
    if flagged:
        q = q.where(TouchSession.action.in_(["step_up", "hold"]))
    rows = db.scalars(q.order_by(TouchSession.created_at.desc()).limit(limit)).all()
    return [{
        "session_id": r.id,
        "user_id": r.user_id,
        "created_at": r.created_at.isoformat(),
        "action": r.action,
        "risk_score": r.risk,
        "reasons": r.result["reasons"],
        "explanation_vi": r.result["explanation_vi"],
        "label": r.label,
    } for r in rows]


@v1.get("/export", tags=["data"], dependencies=[ML])
def export_sessions(response: Response, participant_id: str | None = None, collected_only: bool = True,
                    limit: int = Query(500, ge=1, le=2000), offset: int = Query(0, ge=0),
                    db: Session = Depends(get_db)):
    """Export sessions for model training, oldest first, paged.

    While data remains, the `X-Next-Offset` header gives the offset of the next page; no header means the end.
    """
    # shortcut: filter meta in Python per page; the page and byte budget keep memory bounded
    q = select(TouchSession).order_by(TouchSession.created_at, TouchSession.id).offset(offset).limit(limit)
    out, size, scanned = [], 0, 0
    for r in db.scalars(q, execution_options={"yield_per": 100}):  # load incrementally, not .all() for the whole page
        scanned += 1
        meta = r.raw.get("meta")
        if collected_only and not meta:
            continue
        if participant_id and (meta or {}).get("participant_id") != participant_id:
            continue
        out.append({"session_id": r.id, "user_id": r.user_id, "device_id": r.device_id,
                    "created_at": r.created_at.isoformat(), "meta": meta, "raw": r.raw,
                    "features": r.features, "is_enrollment": r.is_enrollment, "result": r.result,
                    "label": r.label})
        size += len(json.dumps(r.raw)) + len(json.dumps(r.features))
        if size >= EXPORT_BYTE_BUDGET:
            break
    if scanned == limit or size >= EXPORT_BYTE_BUDGET:
        response.headers["X-Next-Offset"] = str(offset + scanned)
    return out


@v1.post("/sessions/{session_id}/label", tags=["dashboard"], dependencies=[OPS])
def label_session(session_id: str, body: schemas.LabelIn, db: Session = Depends(get_db)):
    """An analyst marks it correct (fraud) / wrong (legit). Stored for later training."""
    s = _get_session(db, session_id)
    s.label = body.label
    db.commit()
    return {"session_id": s.id, "label": s.label}


app.include_router(v1)
