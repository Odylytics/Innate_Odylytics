"""Transfer PIN check: wrong tries, lock after 5, emailed OTP unlock, score gate, lazy backfill."""
import random

import pytest

from app import main
from app.db import PinGuard, SessionLocal
from tests.synth import OWNER, human_session
from tests.test_api import H, _enroll, _post_session, client  # noqa: F401  (client is a fixture)

PIN = "135913"
OTPS: list[tuple[str, str]] = []


@pytest.fixture(autouse=True)
def fake_mail(monkeypatch):
    OTPS.clear()
    monkeypatch.setattr(main.mailer, "send_otp", lambda to, code: OTPS.append((to, code)) or True)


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


def test_otp_unlocks_and_resets(client):
    rng = random.Random(5)
    uid = make_account(client, "unlock@example.com", rng)
    for _ in range(5):
        verify(client, uid, "000000", rng)
    code = OTPS[-1][1]
    wrong = "000000" if code != "000000" else "111111"
    r = client.post(f"/v1/users/{uid}/pin/unlock", json={"code": wrong}, headers=H)
    assert r.status_code == 400 and r.json()["detail"] == "otp_wrong"
    r = client.post(f"/v1/users/{uid}/pin/unlock", json={"code": code}, headers=H)
    assert r.status_code == 200 and r.json()["locked"] is False
    _, v = verify(client, uid, PIN, rng)
    assert v.json() == {"ok": True, "tries_left": 5, "locked": False}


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
    d = [client.post(f"/v1/users/{uid}/pin/unlock", json={"code": wrong}, headers=H).json()["detail"] for _ in range(5)]
    assert d == ["otp_wrong"] * 4 + ["otp_exhausted"]
    # even the right (old) code is dead now
    assert client.post(f"/v1/users/{uid}/pin/unlock", json={"code": code}, headers=H).json()["detail"] == "otp_none"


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
    r = client.post(f"/v1/users/{uid}/pin/unlock", json={"code": code}, headers=H)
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
    assert client.post(f"/v1/users/{uid}/pin/unlock", json={"code": OTPS[0][1]}, headers=H).status_code == 400  # old code replaced
    assert client.post(f"/v1/users/{uid}/pin/unlock", json={"code": OTPS[1][1]}, headers=H).status_code == 200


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


def test_phrase_set_once_and_verify(client):
    uid = make_account(client, "phrase@example.com", random.Random(1))
    assert client.post(f"/v1/accounts/login", json={"email": "phrase@example.com", "password": "matkhau1"}, headers=H).json()["has_phrase"] is False
    url = f"/v1/users/{uid}/phrase"
    assert client.post(url + "/verify", json={"phrase": "x"}, headers=H).status_code == 409  # nothing set yet
    assert client.post(url, json={"phrase": "ngắn quá"}, headers=H).status_code == 400
    assert client.post(url, json={"phrase": "Tôi tên là Odylytics, đến từ Việt Nam"}, headers=H).status_code == 200
    assert client.post(url, json={"phrase": "câu khác hẳn nhau nhé"}, headers=H).status_code == 409  # once only
    ok = client.post(url + "/verify", json={"phrase": "toi ten la  ODYLYTICS den tu viet nam!"}, headers=H).json()
    assert ok == {"ok": True, "tries_left": 3}  # tone marks, case, punctuation and spacing do not matter
    bad = client.post(url + "/verify", json={"phrase": "toi ten la ai do"}, headers=H).json()
    assert bad == {"ok": False, "tries_left": 2}
    assert client.post("/v1/accounts/login", json={"email": "phrase@example.com", "password": "matkhau1"}, headers=H).json()["has_phrase"] is True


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
