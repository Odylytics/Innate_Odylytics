"""Transfer PIN check: wrong tries, lock after 5, emailed OTP unlock, score gate, lazy backfill."""
import random

import pytest

from app import main
from app.db import PhraseTyping, PinGuard, SessionLocal, TouchSession, User
from tests.synth import OWNER, human_session
from tests.test_api import H, _enroll, _post_session, client  # noqa: F401  (client is a fixture)

PIN = "135913"
OTPS: list[tuple[str, str]] = []
REASONS: list[str] = []


@pytest.fixture(autouse=True)
def fake_mail(monkeypatch):
    OTPS.clear()
    REASONS.clear()
    monkeypatch.setattr(main.mailer, "send_otp", lambda to, code, reason="pin": OTPS.append((to, code)) or REASONS.append(reason) or True)


def pin_session(user: str, digits: str, rng: random.Random) -> dict:
    """A human-like session whose pin_taps type `digits` (6 taps: the first 4 real taps cycled)."""
    s = human_session(user, OWNER, rng)
    base, taps, t = s["pin_taps"], [], 0.0
    for i, d in enumerate(digits):
        b = base[i % len(base)]
        hold = b["t_up"] - b["t_down"]
        taps.append({**b, "key": d, "t_down": t, "t_up": t + hold})
        t += hold + 90.0
    return {**s, "pin_taps": taps}


def make_account(client, email: str, rng: random.Random, pin: str = PIN, finish: bool = True) -> str:
    a = client.post("/v1/accounts/signup", json={"email": email, "password": "matkhau1"}, headers=H).json()
    uid = a["user_id"]
    _enroll(client, uid, [pin_session(uid, pin, rng) for _ in range(3)])
    if finish:
        assert client.post(f"/v1/users/{uid}/enroll/finish", headers=H).status_code == 200
    return uid


def verify(client, uid: str, digits: str, rng: random.Random):
    sid = _post_session(client, pin_session(uid, digits, rng))
    return sid, client.post(f"/v1/users/{uid}/pin/verify", json={"session_id": sid}, headers=H)


def test_correct_pin_then_score_works(client):
    rng = random.Random(1)
    uid = make_account(client, "ok@example.com", rng)
    sid, r = verify(client, uid, PIN, rng)
    assert r.status_code == 200 and r.json() == {"ok": True, "tries_left": 5, "locked": False}
    s = client.post(f"/v1/sessions/{sid}/score", json={"amount": 100000}, headers=H)
    assert s.status_code == 200 and s.json()["action"] in ("allow", "step_up", "hold")


def test_score_refused_without_verified_pin(client):
    rng = random.Random(2)
    uid = make_account(client, "gate@example.com", rng)
    sid = _post_session(client, pin_session(uid, PIN, rng))  # never verified
    assert client.post(f"/v1/sessions/{sid}/score", json={}, headers=H).status_code == 409
    sid2, r = verify(client, uid, "000000", rng)  # wrong PIN: stored, not scorable
    assert r.json() == {"ok": False, "tries_left": 4, "locked": False}
    assert client.post(f"/v1/sessions/{sid2}/score", json={}, headers=H).status_code == 409


def test_wrong_pin_session_is_marked_for_research(client):
    rng = random.Random(3)
    uid = make_account(client, "mark@example.com", rng)
    sid, _ = verify(client, uid, "999999", rng)
    from app.db import TouchSession
    with SessionLocal() as db:
        assert db.get(TouchSession, sid).raw["pin_check"] == {"ok": False}


def test_five_wrong_lock_and_send_otp(client):
    rng = random.Random(4)
    uid = make_account(client, "lock@example.com", rng)
    left = [verify(client, uid, "000000", rng)[1].json()["tries_left"] for _ in range(5)]
    assert left == [4, 3, 2, 1, 0]
    assert len(OTPS) == 1 and OTPS[0][0] == "lock@example.com" and len(OTPS[0][1]) == 6
    # locked: verify and score both 423, even with the right PIN
    sid, r = verify(client, uid, PIN, rng)
    assert r.status_code == 423
    assert client.post(f"/v1/sessions/{sid}/score", json={}, headers=H).status_code == 423
    # the lock survives a new login
    lg = client.post("/v1/accounts/login", json={"email": "lock@example.com", "password": "matkhau1"}, headers=H).json()
    assert lg["pin_locked"] is True


def test_forgotten_pin_code_resets_pin_and_rhythm(client):
    rng = random.Random(5)
    uid = make_account(client, "unlock@example.com", rng)
    for _ in range(5):
        verify(client, uid, "000000", rng)
    login = lambda: client.post("/v1/accounts/login", json={"email": "unlock@example.com", "password": "matkhau1"}, headers=H).json()  # noqa: E731
    assert login()["pin_reset_required"] is True
    code = OTPS[-1][1]
    plain = client.post(f"/v1/users/{uid}/pin/unlock", json={"code": code}, headers=H)
    assert plain.status_code == 428 and plain.json()["detail"] == "pin_reset_required"  # 5 wrong PINs: a new PIN is required
    wrong = "000000" if code != "000000" else "111111"
    r = client.post(f"/v1/users/{uid}/pin/unlock", json={"code": wrong, "reset_pin": True}, headers=H)
    assert r.status_code == 400 and r.json()["detail"] == "otp_wrong"
    r = client.post(f"/v1/users/{uid}/pin/unlock", json={"code": code, "reset_pin": True}, headers=H)
    assert r.status_code == 200 and r.json() == {"ok": True, "tries_left": 5, "locked": False, "pin_reset": True}
    st = login()
    assert (st["pin_locked"], st["pin_reset_required"], st["template_ready"], st["enrolled_sessions"]) == (False, False, False, 0)
    new_pin = "246802"
    _enroll(client, uid, [pin_session(uid, new_pin, rng) for _ in range(3)])  # a different PIN is accepted (no pin_mismatch)
    assert client.post(f"/v1/users/{uid}/enroll/finish", headers=H).status_code == 200
    assert verify(client, uid, new_pin, rng)[1].json() == {"ok": True, "tries_left": 5, "locked": False}
    assert verify(client, uid, PIN, rng)[1].json()["ok"] is False  # the old PIN no longer works
    with SessionLocal() as db:
        old = [s for s in db.query(TouchSession).filter_by(user_id=uid).all() if (s.raw or {}).get("superseded_by_pin_reset")]
        assert len(old) == 3 and not any(s.is_enrollment for s in old)  # the old set-up entries are kept but no longer count


def test_hold_unlock_keeps_the_pin_unless_asked(client, monkeypatch):
    rng = random.Random(55)
    uid = make_account(client, "keep@example.com", rng)
    _force(monkeypatch, "hold")
    _scored(client, uid, rng)
    st = client.post("/v1/accounts/login", json={"email": "keep@example.com", "password": "matkhau1"}, headers=H).json()
    assert st["pin_locked"] and not st["pin_reset_required"]
    r = client.post(f"/v1/users/{uid}/pin/unlock", json={"code": OTPS[-1][1]}, headers=H)
    assert r.json() == {"ok": True, "tries_left": 5, "locked": False, "pin_reset": False}
    assert verify(client, uid, PIN, rng)[1].json()["ok"]  # same PIN, same rhythm


def test_correct_pin_resets_counter(client):
    rng = random.Random(6)
    uid = make_account(client, "reset@example.com", rng)
    for _ in range(4):
        verify(client, uid, "000000", rng)
    assert verify(client, uid, PIN, rng)[1].json()["tries_left"] == 5
    assert verify(client, uid, "000000", rng)[1].json()["tries_left"] == 4  # not locked by the 5th overall


def test_otp_exhausted_after_five_wrong_codes(client):
    rng = random.Random(7)
    uid = make_account(client, "exh@example.com", rng)
    for _ in range(5):
        verify(client, uid, "000000", rng)
    code = OTPS[-1][1]
    wrong = "000000" if code != "000000" else "111111"
    d = [client.post(f"/v1/users/{uid}/pin/unlock", json={"code": wrong, "reset_pin": True}, headers=H).json()["detail"] for _ in range(5)]
    assert d == ["otp_wrong"] * 4 + ["otp_exhausted"]
    # even the right (old) code is dead now
    assert client.post(f"/v1/users/{uid}/pin/unlock", json={"code": code, "reset_pin": True}, headers=H).json()["detail"] == "otp_none"


def test_otp_expired(client):
    rng = random.Random(8)
    uid = make_account(client, "exp@example.com", rng)
    for _ in range(5):
        verify(client, uid, "000000", rng)
    code = OTPS[-1][1]
    import datetime as dt
    with SessionLocal() as db:
        g = db.get(PinGuard, uid)
        g.otp_expires_at = dt.datetime.now(dt.timezone.utc) - dt.timedelta(minutes=1)
        db.commit()
    r = client.post(f"/v1/users/{uid}/pin/unlock", json={"code": code, "reset_pin": True}, headers=H)
    assert r.status_code == 400 and r.json()["detail"] == "otp_expired"


def test_resend_rate_limit_and_new_code(client):
    rng = random.Random(9)
    uid = make_account(client, "resend@example.com", rng)
    assert client.post(f"/v1/users/{uid}/pin/otp/resend", headers=H).status_code == 409  # not locked yet
    for _ in range(5):
        verify(client, uid, "000000", rng)
    assert client.post(f"/v1/users/{uid}/pin/otp/resend", headers=H).status_code == 429  # a code was just sent
    import datetime as dt
    with SessionLocal() as db:
        g = db.get(PinGuard, uid)
        g.otp_sent_at = dt.datetime.now(dt.timezone.utc) - dt.timedelta(seconds=61)
        db.commit()
    r = client.post(f"/v1/users/{uid}/pin/otp/resend", headers=H)
    assert r.status_code == 200 and r.json() == {"sent": True, "resend_in_s": 60}
    assert len(OTPS) == 2
    assert client.post(f"/v1/users/{uid}/pin/unlock", json={"code": OTPS[0][1], "reset_pin": True}, headers=H).status_code == 400  # old code replaced
    assert client.post(f"/v1/users/{uid}/pin/unlock", json={"code": OTPS[1][1], "reset_pin": True}, headers=H).status_code == 200


def test_pin_stored_only_as_hash_and_backfilled_lazily(client):
    rng = random.Random(10)
    uid = make_account(client, "lazy@example.com", rng, finish=False)  # no PinGuard yet (like an account enrolled before this change)
    with SessionLocal() as db:
        assert db.get(PinGuard, uid) is None
    client.post(f"/v1/users/{uid}/enroll/finish", headers=H)
    with SessionLocal() as db:
        db.delete(db.get(PinGuard, uid))  # simulate the old account
        db.commit()
    _, r = verify(client, uid, PIN, rng)  # backfilled from its enrollment sessions
    assert r.json()["ok"] is True
    with SessionLocal() as db:
        h = db.get(PinGuard, uid).pin_hash
    assert PIN not in h and h.startswith("scrypt$")


def test_non_account_users_are_not_gated(client):
    rng = random.Random(11)
    sid = _post_session(client, human_session("plain_user", OWNER, rng))
    assert client.post(f"/v1/sessions/{sid}/score", json={}, headers=H).status_code == 200


def _force(monkeypatch, action):
    monkeypatch.setattr(main.fusion, "fuse", lambda *a, **k: (0.9, action, None))


def _scored(client, uid, rng):
    """A transfer session with the right PIN, verified and scored (the action comes from the monkeypatched fusion)."""
    sid = _post_session(client, pin_session(uid, PIN, rng))
    assert client.post(f"/v1/users/{uid}/pin/verify", json={"session_id": sid}, headers=H).json()["ok"]
    return sid, client.post(f"/v1/sessions/{sid}/score", json={"recipient_is_new": False, "amount": 500000}, headers=H)


def typed(gaps: list[float]) -> list[dict]:
    """Key events with the given inter-key gaps (ms)."""
    t, ev = 0.0, [{"t": 0.0, "kind": "key", "n": 1, "cls": "letter"}]
    for g in gaps:
        t += g
        ev.append({"t": t, "kind": "key", "n": 1, "cls": "letter"})
    return ev


def steady(rng: random.Random, n: int = 26) -> list[dict]:
    return typed([rng.gauss(180, 25) for _ in range(n)])


def copy_sentence(client, uid: str, path: str, events: list[dict], **extra):
    c = client.get("/v1/challenge", headers=H).json()
    return client.post(f"/v1/users/{uid}/typing/{path}", json={"token": c["token"], "text": c["phrase"], "events": events, **extra}, headers=H)


def enroll_typing(client, uid: str, rng: random.Random):
    for k in range(3):
        r = copy_sentence(client, uid, "enroll", steady(rng))
        assert r.status_code == 200, r.text
        assert r.json() == {"enrolled": k + 1, "needed": 3, "ready": k == 2}


def test_typing_enroll_three_sentences(client):
    rng = random.Random(1)
    uid = make_account(client, "typing@example.com", rng)
    login = lambda: client.post("/v1/accounts/login", json={"email": "typing@example.com", "password": "matkhau1"}, headers=H).json()  # noqa: E731
    assert (login()["has_typing"], login()["typing_enrolled"]) == (False, 0)
    c = client.get("/v1/challenge", headers=H).json()
    bad = client.post(f"/v1/users/{uid}/typing/enroll", json={"token": c["token"], "text": "mot cau khac han", "events": steady(rng)}, headers=H)
    assert bad.status_code == 400 and bad.json()["detail"] == "text_mismatch"
    few = client.post(f"/v1/users/{uid}/typing/enroll", json={"token": c["token"], "text": c["phrase"], "events": steady(rng, 5)}, headers=H)
    assert few.json()["detail"] == "too_few_keys"
    ok = client.post(f"/v1/users/{uid}/typing/enroll", json={"token": c["token"], "text": c["phrase"].replace("ầ", "a"), "events": steady(rng)}, headers=H)
    assert ok.status_code == 200  # tone marks do not matter; the token was not used up by the two rejected tries
    again = client.post(f"/v1/users/{uid}/typing/enroll", json={"token": c["token"], "text": c["phrase"], "events": steady(rng)}, headers=H)
    assert again.status_code == 409 and again.json()["detail"] == "challenge_reused"
    for _ in range(2):
        assert copy_sentence(client, uid, "enroll", steady(rng)).status_code == 200
    assert (login()["has_typing"], login()["typing_enrolled"]) == (True, 3)
    assert copy_sentence(client, uid, "enroll", steady(rng)).status_code == 409  # profile complete
    with SessionLocal() as db:
        rows = db.query(PhraseTyping).filter_by(user_id=uid, purpose="enrol_en").all()
        assert len(rows) == 3 and all(set(e) == {"t", "kind", "n"} for e in rows[0].events)  # no character class, no text


def test_vietnamese_profile_from_before_english_does_not_count(client):
    rng = random.Random(71)
    uid = make_account(client, "oldvi@example.com", rng)
    with SessionLocal() as db:  # 3 set-up sentences stored the old way (Vietnamese, purpose "enroll")
        for _ in range(3):
            db.add(PhraseTyping(user_id=uid, purpose="enroll", events=steady(rng)))
        db.commit()
    st = client.post("/v1/accounts/login", json={"email": "oldvi@example.com", "password": "matkhau1"}, headers=H).json()
    assert (st["has_typing"], st["typing_enrolled"]) == (False, 0)  # copies the 3 English sentences again


def test_typing_matches_the_owner_and_one_miss_locks(client, monkeypatch):
    rng = random.Random(3)
    uid = make_account(client, "rhythm@example.com", rng)
    enroll_typing(client, uid, rng)
    _force(monkeypatch, "step_up")
    sid, r = _scored(client, uid, rng)
    assert r.json()["action"] == "step_up" and not r.json()["locked"]
    few = copy_sentence(client, uid, "verify", typed([180.0] * 5), session_id=sid)  # keyboard suggestions: not a try
    assert few.status_code == 400 and few.json()["detail"] == "too_few_keys"
    same = copy_sentence(client, uid, "verify", steady(rng), session_id=sid).json()
    assert same["ok"] and same["tries_left"] == 1 and not same["locked"]
    sid, _ = _scored(client, uid, rng)
    slow = lambda: typed([rng.gauss(650, 260) for _ in range(26)])  # noqa: E731  another person: much slower, uneven
    miss = copy_sentence(client, uid, "verify", slow(), session_id=sid).json()
    assert miss == {**miss, "ok": False, "reason": "rhythm", "tries_left": 0, "locked": True}  # one sentence: one miss locks
    assert REASONS == ["phrase"] and len(OTPS) == 1
    assert copy_sentence(client, uid, "verify", steady(rng), session_id=sid).status_code == 423  # locked until the emailed code
    assert client.post(f"/v1/users/{uid}/pin/unlock", json={"code": OTPS[0][1]}, headers=H).json()["ok"]
    sid, _ = _scored(client, uid, rng)
    assert copy_sentence(client, uid, "verify", steady(rng), session_id=sid).json()["ok"]  # a new step-up starts fresh


def test_typing_verify_needs_a_step_up_session_and_a_profile(client, monkeypatch):
    rng = random.Random(4)
    uid = make_account(client, "need@example.com", rng)
    _force(monkeypatch, "step_up")
    sid, _ = _scored(client, uid, rng)
    assert copy_sentence(client, uid, "verify", steady(rng), session_id=sid).json()["detail"] == "typing_not_set"
    enroll_typing(client, uid, rng)
    _force(monkeypatch, "allow")
    sid, r = _scored(client, uid, rng)
    assert r.json()["action"] == "allow"
    assert copy_sentence(client, uid, "verify", steady(rng), session_id=sid).status_code == 409


def test_simulated_bot_knows_the_pin_is_held_and_locks_nothing(client):
    rng = random.Random(61)
    uid = make_account(client, "botsim@example.com", rng)
    with SessionLocal() as db:
        before = db.get(User, uid).template
    r = client.post(f"/v1/users/{uid}/simulate/bot", headers=H)
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["action"] == "hold" and out["human_score"] < 0.5 and not out["locked"]
    assert "tap_exact_center" in out["reasons"] or "timing_too_regular" in out["reasons"]
    assert not OTPS and not REASONS  # no email, no lock
    st = client.post("/v1/accounts/login", json={"email": "botsim@example.com", "password": "matkhau1"}, headers=H).json()
    assert st["pin_locked"] is False
    with SessionLocal() as db:
        assert db.get(User, uid).template == before  # nothing learned
        s = db.get(TouchSession, out["session_id"])
        assert s.raw["simulated"] == "bot" and _pin_digits_of(s.raw) == PIN  # it typed the account's real PIN
    assert verify(client, uid, PIN, rng)[1].json()["ok"]  # the owner can still transfer
    assert client.post("/v1/users/nobody/simulate/bot", headers=H).status_code == 404


def _pin_digits_of(raw):
    return "".join(t["key"] for t in raw["pin_taps"])


def test_hold_locks_transfers_and_emails_code(client, monkeypatch):
    rng = random.Random(5)
    uid = make_account(client, "hold@example.com", rng)
    _force(monkeypatch, "hold")
    sid, r = _scored(client, uid, rng)
    assert r.json()["action"] == "hold" and r.json()["locked"] is True
    assert REASONS == ["hold"] and OTPS[0][0] == "hold@example.com"
    sid2 = _post_session(client, pin_session(uid, PIN, rng))
    assert client.post(f"/v1/users/{uid}/pin/verify", json={"session_id": sid2}, headers=H).status_code == 423
    assert client.post(f"/v1/users/{uid}/pin/unlock", json={"code": OTPS[0][1]}, headers=H).json()["locked"] is False


def test_hold_does_not_lock_plain_api_users(client, monkeypatch):
    _force(monkeypatch, "hold")
    rng = random.Random(6)
    _enroll(client, "plain_u", [human_session("plain_u", OWNER, rng) for _ in range(3)])
    sid = _post_session(client, human_session("plain_u", OWNER, rng))
    r = client.post(f"/v1/sessions/{sid}/score", json={"recipient_is_new": False, "amount": 1}, headers=H).json()
    assert r["action"] == "hold" and not r["locked"] and not OTPS


def test_setup_entry_must_match_first_pin(client):
    rng = random.Random(2)
    uid = client.post("/v1/accounts/signup", json={"email": "setup@example.com", "password": "matkhau1"}, headers=H).json()["user_id"]

    def enroll(pin):
        sid = _post_session(client, pin_session(uid, pin, rng))
        return client.post(f"/v1/users/{uid}/enroll", json={"session_id": sid, "keep_open": True}, headers=H)

    assert enroll(PIN).status_code == 200
    r = enroll("246802")  # e.g. the app was closed and reopened, the typed PIN differs
    assert (r.status_code, r.json()["detail"]) == (400, "pin_mismatch")
    assert enroll(PIN).status_code == 200


def test_stage_script_is_admin_only_and_never_locks(client, monkeypatch):
    """#/finale (final-round pitch): first transfer allow, later step_up, the bot hold, whatever the models say; admins only."""
    monkeypatch.setattr(main, "ADMIN_EMAILS", {"admin@example.com"})
    rng = random.Random(91)
    uid = make_account(client, "Admin@Example.com", rng)
    other = make_account(client, "guest@example.com", rng)
    assert client.get(f"/v1/users/{uid}/admin", headers=H).json() == {"admin": True}
    assert client.get(f"/v1/users/{other}/admin", headers=H).json() == {"admin": False}
    enroll_typing(client, uid, rng)

    def scored(user, script):
        sid = _post_session(client, pin_session(user, PIN, rng))
        assert client.post(f"/v1/users/{user}/pin/verify", json={"session_id": sid}, headers=H).json()["ok"]
        return sid, client.post(f"/v1/sessions/{sid}/score", json={"recipient_is_new": False, "amount": 500000, "script": script}, headers=H)

    assert scored(other, "allow")[1].status_code == 403
    assert client.post(f"/v1/users/{other}/simulate/bot?script=true", headers=H).status_code == 403
    with SessionLocal() as db:
        before = db.get(User, uid).template
    _force(monkeypatch, "hold")  # the models would hold: the script still wins, and nothing is locked
    sid, r = scored(uid, "allow")
    assert r.status_code == 200 and r.json()["action"] == "allow" and not r.json()["locked"]
    _force(monkeypatch, "allow")
    sid, r = scored(uid, "step_up")
    assert r.json()["action"] == "step_up"
    slow = typed([rng.gauss(650, 260) for _ in range(26)])
    miss = copy_sentence(client, uid, "verify", slow, session_id=sid).json()
    assert miss["ok"] is False and miss["locked"] is False  # shown as a miss, but the stage account is not locked
    monkeypatch.undo()
    monkeypatch.setattr(main, "ADMIN_EMAILS", {"admin@example.com"})
    monkeypatch.setattr(main.mailer, "send_otp", lambda *a, **k: OTPS.append(a) or True)
    bot = client.post(f"/v1/users/{uid}/simulate/bot?script=true", headers=H).json()
    assert bot["action"] == "hold" and not bot["locked"]
    assert not OTPS
    with SessionLocal() as db:
        assert db.get(User, uid).template == before  # nothing learned
        assert db.get(PinGuard, uid) is None or db.get(PinGuard, uid).locked_at is None


def test_admin_accounts_are_never_locked_and_an_old_lock_is_cleared(client, monkeypatch):
    monkeypatch.setattr(main, "ADMIN_EMAILS", {"stage2@example.com"})
    rng = random.Random(93)
    uid = make_account(client, "stage2@example.com", rng)
    for _ in range(7):  # wrong PINs do not count for an admin
        sid = _post_session(client, pin_session(uid, "000000", rng))
        r = client.post(f"/v1/users/{uid}/pin/verify", json={"session_id": sid}, headers=H).json()
        assert r["ok"] is False and r["locked"] is False
    _force(monkeypatch, "hold")  # a hold outside the script does not lock an admin either
    _, r = _scored(client, uid, rng)
    assert r.json()["action"] == "hold" and not r.json()["locked"]
    assert not OTPS
    with SessionLocal() as db:  # a lock from before this change
        g = db.get(PinGuard, uid)
        g.locked_at, g.failed = main._now(), 5
        db.commit()
    st = client.post("/v1/accounts/login", json={"email": "stage2@example.com", "password": "matkhau1"}, headers=H).json()
    assert st["pin_locked"] is False and st["pin_reset_required"] is False
    sid = _post_session(client, pin_session(uid, PIN, rng))
    assert client.post(f"/v1/users/{uid}/pin/verify", json={"session_id": sid}, headers=H).json()["ok"]


def _legacy_setup(client, email: str, pins: list[str], rng: random.Random) -> str:
    """A closed set-up from before 24/12, when an entry whose taps are not exactly the 6 digits was accepted."""
    uid = client.post("/v1/accounts/signup", json={"email": email, "password": "matkhau1"}, headers=H).json()["user_id"]
    sids = [_post_session(client, pin_session(uid, p, rng)) for p in pins]
    with SessionLocal() as db:
        rows = [db.get(TouchSession, sid) for sid in sids]
        for s in rows:
            s.is_enrollment = True
        db.get(User, uid).template = main.owner.build_template([s.features for s in rows])
        db.commit()
    return uid


def test_phantom_tap_in_the_first_setup_entry_does_not_block_transfers(client):
    rng = random.Random(41)
    uid = _legacy_setup(client, "phantom1@example.com", ["1" + PIN, PIN, PIN], rng)
    _, r = verify(client, uid, PIN, rng)
    assert r.status_code == 200 and r.json()["ok"] is True


def test_login_reopens_a_setup_with_no_readable_pin(client):
    rng = random.Random(42)
    uid = _legacy_setup(client, "phantom2@example.com", ["1" + PIN] * 3, rng)
    assert verify(client, uid, PIN, rng)[1].status_code == 409
    a = client.post("/v1/accounts/login", json={"email": "phantom2@example.com", "password": "matkhau1"}, headers=H).json()
    assert a["template_ready"] is False and a["enrolled_sessions"] == 0
    _enroll(client, uid, [pin_session(uid, PIN, rng) for _ in range(3)])
    assert verify(client, uid, PIN, rng)[1].json()["ok"] is True


def test_setup_refuses_an_entry_without_exactly_six_digits(client):
    rng = random.Random(43)
    uid = client.post("/v1/accounts/signup", json={"email": "phantom3@example.com", "password": "matkhau1"}, headers=H).json()["user_id"]
    r = client.post(f"/v1/users/{uid}/enroll", json={"session_id": _post_session(client, pin_session(uid, "1" + PIN, rng))}, headers=H)
    assert r.status_code == 400 and r.json()["detail"] == "pin_unreadable"
