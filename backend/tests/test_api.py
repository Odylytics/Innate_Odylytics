import os
import random
import tempfile

os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(tempfile.mkdtemp(), "test.db")
# test-key has all permissions for the flow tests; sdk-key/ops-key/ml-key have one permission each for the permission tests
os.environ["NHIP_API_KEYS"] = "test-key,sdk-key"
os.environ["NHIP_OPS_KEYS"] = "test-key,ops-key"
os.environ["NHIP_ML_KEYS"] = "test-key,ml-key"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.scoring import owner  # noqa: E402
from tests.synth import IMPOSTOR, OWNER, bot_session, human_session  # noqa: E402

H = {"X-API-Key": "test-key"}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _post_session(client, body) -> str:
    r = client.post("/v1/sessions", json=body, headers=H)
    assert r.status_code == 200, r.text
    return r.json()["session_id"]


def _score(client, sid, **ctx) -> dict:
    r = client.post(f"/v1/sessions/{sid}/score", json=ctx, headers=H)
    assert r.status_code == 200, r.text
    return r.json()


def test_health_and_auth(client):
    h = client.get("/health").json()
    assert h["status"] == "ok" and set(h["models"]) == {"human", "owner"}
    assert client.post("/v1/sessions", json={"user_id": "x"}).status_code == 401
    assert client.post("/v1/sessions", json={"user_id": "x"}, headers={"X-API-Key": "sai"}).status_code == 401


def test_rejects_bad_input(client):
    body = bot_session("bad")
    body["pin_taps"][0]["t_up"] = -1 + body["pin_taps"][0]["t_down"]
    assert client.post("/v1/sessions", json=body, headers=H).status_code == 422
    assert client.post("/v1/sessions", json={"user_id": "a b"}, headers=H).status_code == 422


def test_full_flow(client):
    rng = random.Random(7)
    user = "owner1"

    # Not enrolled -> owner_match None
    first = _score(client, _post_session(client, human_session(user, OWNER, rng)))
    assert first["owner_match"] is None and "not_enrolled" in first["reasons"]

    for i in range(3):
        r = client.post(f"/v1/users/{user}/enroll",
                        json={"session_id": _post_session(client, human_session(user, OWNER, rng))}, headers=H)
        assert r.status_code == 200
    assert {k: r.json()[k] for k in ("user_id", "enrolled_sessions", "template_ready", "enroll_open")} == {
        "user_id": user, "enrolled_sessions": 3, "template_ready": True, "enroll_open": False}

    # Real owner, known recipient -> allowed through (on most attempts)
    owner_results = [_score(client, _post_session(client, human_session(user, OWNER, rng)), amount=100_000)
                     for _ in range(5)]
    assert sum(r["action"] == "allow" for r in owner_results) >= 4, owner_results
    assert all(r["human_score"] > 0.7 for r in owner_results)

    # Someone else who knows the PIN -> require extra verification, with a specific reason
    imp = _score(client, _post_session(client, human_session(user, IMPOSTOR, rng)), amount=100_000)
    assert imp["action"] in ("step_up", "hold"), imp
    assert imp["owner_match"] < 0.5
    assert any(r.startswith(("pin_rhythm_", "tap_offset_")) for r in imp["reasons"])
    assert "không khớp thói quen" in imp["explanation_vi"]

    # Bot -> hold the order, report not human
    bot = _score(client, _post_session(client, bot_session(user)), recipient_is_new=True, amount=5_000_000)
    assert bot["action"] == "hold" and bot["human_score"] < 0.3, bot
    assert "tap_exact_center" in bot["reasons"] and "new_recipient" in bot["reasons"]
    assert "amount_unusual" in bot["reasons"]  # 50x the historical median

    # The template is updated after real-owner sessions are allowed through
    assert client.get(f"/v1/users/{user}", headers=H).json()["template_updates"] >= 1

    # Dashboard
    flagged = client.get("/v1/sessions?flagged=true", headers=H).json()
    ids = {f["session_id"] for f in flagged}
    assert {imp["session_id"], bot["session_id"]} <= ids
    r = client.post(f"/v1/sessions/{bot['session_id']}/label", json={"label": "fraud"}, headers=H)
    assert r.json()["label"] == "fraud"


def test_enroll_rejects_other_users_session(client):
    sid = _post_session(client, human_session("alice", OWNER, random.Random(1)))
    assert client.post("/v1/users/bob/enroll", json={"session_id": sid}, headers=H).status_code == 400


def test_template_drift_is_capped():
    rng = random.Random(3)
    from app.scoring import features

    feats = [features.extract(human_session("u", OWNER, rng)) for _ in range(3)]
    tpl = owner.build_template(feats)
    far = {k: v + 1000 for k, v in feats[0].items()}  # an attacker "teaches gradually" with far-off sessions
    for _ in range(200):
        tpl = owner.update(tpl, far)
    for k in tpl["mu"]:
        assert abs(tpl["mu"][k] - tpl["mu0"][k]) <= owner.DRIFT_CAP * tpl["sd"][k] + 1e-9


def test_collection_meta_and_export(client):
    rng = random.Random(11)
    body = human_session("acc_p01", OWNER, rng)
    body["meta"] = {"participant_id": "p01", "sitting": 1, "role": "genuine"}
    sid = _post_session(client, body)
    imp = human_session("acc_p01", IMPOSTOR, rng)
    imp["meta"] = {"participant_id": "p02", "sitting": 1, "role": "impostor", "note": "xem chủ bấm 1 lần"}
    _post_session(client, imp)
    _post_session(client, human_session("acc_p01", OWNER, rng))  # no meta -> not exported

    bad = dict(body, meta={"participant_id": "p01", "sitting": 0, "role": "genuine"})
    assert client.post("/v1/sessions", json=bad, headers=H).status_code == 422

    rows = client.get("/v1/export", headers=H).json()
    mine = [r for r in rows if r["user_id"] == "acc_p01"]
    assert [r["meta"]["role"] for r in mine] == ["genuine", "impostor"]
    assert mine[0]["session_id"] == sid and "pin_hold_0" in mine[0]["features"]
    assert [r["meta"]["participant_id"] for r in client.get("/v1/export?participant_id=p02", headers=H).json()] == ["p02"]


def test_collect_page_name_email_and_pin(client):
    body = human_session("acc_mail", OWNER, random.Random(12))
    body["meta"] = {"participant_id": "e1a2b3", "sitting": 1, "role": "genuine",
                    "full_name": "Nguyễn Văn A", "email": "a@example.com"}
    _post_session(client, body)
    bad = dict(body, meta=dict(body["meta"], email="khong-phai-email"))
    assert client.post("/v1/sessions", json=bad, headers=H).status_code == 422
    row = client.get("/v1/export?participant_id=e1a2b3", headers=H).json()[0]
    assert row["meta"]["email"] == "a@example.com" and row["meta"]["full_name"] == "Nguyễn Văn A"
    assert "pin_hold_0" in row["features"]
    # the collection page intentionally stores the PIN digits the participant chose (pin_taps[].key) for research
    assert "".join(t["key"] for t in row["raw"]["pin_taps"]) == "".join(t["key"] for t in body["pin_taps"])


def test_unflagged_list_skips_unscored_sessions(client):
    _post_session(client, human_session("unscored", OWNER, random.Random(5)))
    r = client.get("/v1/sessions?flagged=false", headers=H)
    assert r.status_code == 200
    assert all(s["action"] is not None for s in r.json())


def test_bot_meta_requires_tactic(client):
    body = bot_session("acc_bot")
    for meta, code in [({"participant_id": "sim", "sitting": 1, "role": "bot", "tactic": 2}, 200),
                       ({"participant_id": "sim", "sitting": 1, "role": "bot"}, 422),
                       ({"participant_id": "p01", "sitting": 1, "role": "genuine", "tactic": 1}, 422)]:
        assert client.post("/v1/sessions", json=dict(body, meta=meta), headers=H).status_code == code


def test_root_redirects_to_docs(client):
    r = client.get("/", follow_redirects=False)
    assert r.status_code == 307 and r.headers["location"] == "/docs"


def _replayed(src: dict, user: str, rng: random.Random, noise: float = 0.05) -> dict:
    """Replay a real session: time ±noise, coordinates ±2 px (like tactic 3)."""
    import copy
    s = copy.deepcopy(src)
    s["user_id"] = user
    t = 0.0
    taps = sorted(s["pin_taps"], key=lambda x: x["t_down"])
    for i, tap in enumerate(taps):
        hold = (tap["t_up"] - tap["t_down"]) * rng.uniform(1 - noise, 1 + noise)
        gap = (taps[i + 1]["t_down"] - tap["t_up"]) * rng.uniform(1 - noise, 1 + noise) if i < len(taps) - 1 else 0
        tap["x"] += rng.uniform(-2, 2)
        tap["y"] += rng.uniform(-2, 2)
        tap["t_down"], tap["t_up"] = t, t + hold
        t += hold + gap
    s["pin_taps"] = taps
    return s


def test_replayed_session_is_held_but_new_human_session_is_not(client):
    rng = random.Random(11)
    user = "replay_victim"
    sessions = [human_session(user, OWNER, rng) for _ in range(4)]
    for s in sessions[:3]:
        sid = _post_session(client, s)
        assert client.post(f"/v1/users/{user}/enroll", json={"session_id": sid}, headers=H).status_code == 200

    # a new real-person session (not a copy) is not treated as a replay
    fresh = _score(client, _post_session(client, sessions[3]))
    assert "replayed_session" not in fresh["reasons"]

    # replay an enrolled session, adding small noise -> hold the order
    r = _score(client, _post_session(client, _replayed(sessions[0], user, rng)))
    assert r["action"] == "hold" and "replayed_session" in r["reasons"]


def _typed(name, rng, n, cls, start=0.0, gap=170.0):
    t, ev = start, []
    for _ in range(n):
        t += max(30.0, rng.gauss(gap, gap * 0.35))
        ev.append({"t": t, "kind": "key", "n": 1, "cls": cls})
    return {"name": name, "events": ev}


def test_text_set_without_keys_is_flagged_but_typing_and_paste_are_not(client):
    rng = random.Random(21)
    user = "fields_user"

    typed = human_session(user, OWNER, rng)
    typed["fields"] = [_typed("amount", rng, 6, "digit"), _typed("note", rng, 20, "letter", 2000)]
    r = _score(client, _post_session(client, typed))
    assert "text_set_without_keys" not in r["reasons"] and r["action"] != "hold"

    pasted = human_session(user, OWNER, rng)  # recipient pasted from the contacts: normal
    pasted["fields"] = [{"name": "recipient", "events": [{"t": 900, "kind": "paste", "n": 10}]},
                        _typed("amount", rng, 6, "digit", 1500)]
    r = _score(client, _post_session(client, pasted))
    assert "text_set_without_keys" not in r["reasons"]

    bot = human_session(user, OWNER, rng)  # amount set directly, no keys (ACTION_SET_TEXT style)
    bot["fields"] = [{"name": "amount", "events": [{"t": 800, "kind": "set_text", "n": 6}]}]
    r = _score(client, _post_session(client, bot))
    assert "text_set_without_keys" in r["reasons"] and r["action"] == "hold"


def test_field_events_reject_content_and_bad_kinds(client):
    rng = random.Random(22)
    base = human_session("fields_bad", OWNER, rng)
    base["fields"] = [{"name": "note", "events": [{"t": 1, "kind": "teleport", "n": 1}]}]
    assert client.post("/v1/sessions", json=base, headers=H).status_code == 422
    base["fields"] = [{"name": "password", "events": []}]
    assert client.post("/v1/sessions", json=base, headers=H).status_code == 422


def test_field_typing_rhythm_enters_identity_features_only_with_enough_keys():
    from app.scoring import bot_features, features
    rng = random.Random(23)
    s = human_session("u", OWNER, rng)
    s["fields"] = [_typed("note", rng, 12, "letter"), _typed("amount", rng, 2, "digit")]  # amount field too short
    f = features.extract(s)
    assert "fld_note_gap_mean" in f and "fld_amount_gap_mean" not in f
    b = bot_features.extract(s)
    assert b["fld_set_text_frac"] == 0.0 and b["fld_count"] == 2.0
    s["fields"] = [{"name": "amount", "events": [{"t": 5, "kind": "set_text", "n": 6}]}]
    assert bot_features.extract(s)["fld_amount_set_text"] == 1.0


def test_human_model_is_loaded_and_separates_bot_from_human():
    pytest.importorskip("lightgbm")  # the model is optional (`ml` group)
    from app.scoring import human_model
    assert human_model.loaded()
    rng = random.Random(31)
    humans = [human_model.predict(human_session("m", OWNER, rng)) for _ in range(50)]
    assert sum(p < 0.5 for p in humans) <= 2  # fake humans are not judged to be machines
    assert human_model.predict(bot_session("m")) < 0.5


def test_human_model_is_optional(monkeypatch):
    from app.scoring import human_model
    monkeypatch.setattr(human_model, "_state", {"m": None})  # as if lightgbm or the model file were missing
    assert human_model.predict(bot_session("m")) is None and not human_model.loaded()


def test_keys_are_scoped_by_role(client):
    sdk, ops, ml = ({"X-API-Key": k} for k in ("sdk-key", "ops-key", "ml-key"))
    sid = _post_session(client, human_session("scope_u", OWNER, random.Random(21)))
    # the SDK key (which sits in the web app) cannot open the dashboard, label, or export
    assert client.get("/v1/export", headers=sdk).status_code == 403
    assert client.get("/v1/sessions", headers=sdk).status_code == 403
    assert client.post(f"/v1/sessions/{sid}/label", json={"label": "legit"}, headers=sdk).status_code == 403
    # the ops key is dashboard only, the ml key is export only
    assert client.get("/v1/sessions", headers=ops).status_code == 200
    assert client.get("/v1/export", headers=ops).status_code == 403
    assert client.get("/v1/export", headers=ml).status_code == 200
    assert client.post("/v1/sessions", json=human_session("x", OWNER, random.Random(1)), headers=ml).status_code == 403
    # an unknown key is still 401; a non-ASCII header does not crash the server
    assert client.get("/v1/export", headers={"X-API-Key": "sai"}).status_code == 401
    assert client.get("/v1/export", headers={"X-API-Key": "khóa".encode()}).status_code == 401


def _enroll(client, user, sessions):
    for body in sessions:
        r = client.post(f"/v1/users/{user}/enroll", json={"session_id": _post_session(client, body)}, headers=H)
        assert r.status_code == 200, r.text
    return r.json()


def test_enrollment_locked_once_template_ready(client):
    rng = random.Random(31)
    assert _enroll(client, "lock_u", [human_session("lock_u", OWNER, rng) for _ in range(3)])["template_ready"]
    tpl_before = client.get("/v1/users/lock_u", headers=H).json()
    # an attacker injects their own rhythm into an enrolled account -> blocked, the template stays unchanged
    sid = _post_session(client, human_session("lock_u", IMPOSTOR, rng))
    r = client.post("/v1/users/lock_u/enroll", json={"session_id": sid}, headers=H)
    assert r.status_code == 409
    assert client.get("/v1/users/lock_u", headers=H).json() == tpl_before


def test_enrolled_user_without_pin_evidence_is_not_allowed(client):
    rng = random.Random(41)
    no_swipe = [dict(human_session("pin_u", OWNER, rng), swipes=[]) for _ in range(3)]  # the template has no swipe features
    _enroll(client, "pin_u", no_swipe)
    swipe_only = {"user_id": "pin_u", "pin_taps": [],
                  "swipes": [{"points": [{"t": 0, "x": 200, "y": 600}, {"t": 40, "x": 230, "y": 540},
                                         {"t": 90, "x": 290, "y": 330}]}]}
    r = _score(client, _post_session(client, swipe_only))
    assert r["owner_match"] == 0 and r["action"] != "allow", r
    assert "missing_pin_evidence" in r["reasons"]
    # a PIN shorter than the enrolled PIN also must not count as a match
    short = human_session("pin_u", OWNER, rng)
    short["pin_taps"] = short["pin_taps"][:1]
    assert _score(client, _post_session(client, short))["action"] != "allow"


def test_sdk_key_has_no_public_default_outside_local(tmp_path):
    import subprocess
    import sys

    code = "import app.main as m; print(m.SCOPE_KEYS['sdk'])"
    env = {k: v for k, v in os.environ.items() if not k.startswith("NHIP_")}
    # real DB with NHIP_API_KEYS forgotten -> no key is valid (closed), no fallback to demo-key
    pg = dict(env, DATABASE_URL="postgresql://u:p@localhost:1/db")
    assert subprocess.run([sys.executable, "-c", code], env=pg, capture_output=True, text=True,
                          check=True).stdout.strip() == "[]"
    local = dict(env, DATABASE_URL=f"sqlite:///{tmp_path / 'x.db'}")
    assert subprocess.run([sys.executable, "-c", code], env=local, capture_output=True, text=True,
                          check=True).stdout.strip() == "['demo-key']"
    # no admin account by default either: sign-up does not verify the email
    assert subprocess.run([sys.executable, "-c", "import app.main as m; print(m.ADMIN_EMAILS)"], env=local, capture_output=True, text=True,
                          check=True).stdout.strip() == "set()"


def _export_all(client, **params):
    rows, offset, pages = [], "0", 0
    while offset is not None:
        r = client.get("/v1/export", params={**params, "offset": offset}, headers=H)
        assert r.status_code == 200
        rows += r.json()
        offset, pages = r.headers.get("x-next-offset"), pages + 1
    return rows, pages


def test_export_is_paged_and_byte_bounded(client, monkeypatch):
    import app.main as m

    rng = random.Random(51)
    for i in range(5):
        body = human_session("page_u", OWNER, rng)
        body["meta"] = {"participant_id": "page_p", "sitting": 1, "role": "genuine"}
        _post_session(client, body)
    everything, _ = _export_all(client, participant_id="page_p")
    assert len(everything) == 5
    # small pages: following X-Next-Offset still gets everything, no duplicates
    paged, pages = _export_all(client, participant_id="page_p", limit=2)
    assert [r["session_id"] for r in paged] == [r["session_id"] for r in everything] and pages > 1
    # small byte budget: each page stops early but everything is still fetched over several pages
    monkeypatch.setattr(m, "EXPORT_BYTE_BUDGET", 1)
    budgeted, pages = _export_all(client, participant_id="page_p")
    assert len(budgeted) == 5 and pages >= 5


def test_swipe_size_caps(client):
    body = human_session("cap_u", OWNER, random.Random(61))
    body["swipes"] = [{"points": [{"t": i, "x": 200, "y": 600 - i} for i in range(201)]}]
    assert client.post("/v1/sessions", json=body, headers=H).status_code == 422
    body["swipes"] = [{"points": [{"t": 0, "x": 0, "y": 0}, {"t": 1, "x": 1, "y": 1}]}] * 31
    assert client.post("/v1/sessions", json=body, headers=H).status_code == 422


def test_human_model_is_not_applied_to_sessions_without_pin_taps():
    from app.scoring import human_model
    assert human_model.predict({"user_id": "x", "pin_taps": [], "swipes": [], "screens": []}) is None


def test_challenge_field_set_text_or_pasted_is_machine_but_typing_is_not(client):
    rng = random.Random(51)
    user = "challenge_user"
    typed = human_session(user, OWNER, rng)
    typed["fields"] = [dict(_typed("challenge", rng, 16, "letter"), expected_len=16)]
    r = _score(client, _post_session(client, typed))
    assert "text_set_without_keys" not in r["reasons"] and "challenge_pasted" not in r["reasons"]

    direct = human_session(user, OWNER, rng)  # the whole challenge phrase set directly (ACTION_SET_TEXT style)
    direct["fields"] = [{"name": "challenge", "expected_len": 16, "events": [{"t": 900, "kind": "set_text", "n": 16}]}]
    r = _score(client, _post_session(client, direct))
    assert "text_set_without_keys" in r["reasons"] and r["action"] == "hold"

    pasted = human_session(user, OWNER, rng)  # whole phrase pasted
    pasted["fields"] = [{"name": "challenge", "expected_len": 16, "events": [{"t": 900, "kind": "paste", "n": 16}]}]
    r = _score(client, _post_session(client, pasted))
    assert "challenge_pasted" in r["reasons"]

    autocorrected = human_session(user, OWNER, rng)  # the keyboard autocorrects one word: NOT a whole-phrase paste
    autocorrected["fields"] = [dict(_typed("challenge", rng, 14, "letter"), expected_len=16)]
    autocorrected["fields"][0]["events"].append({"t": 9000, "kind": "paste", "n": 3})
    assert "challenge_pasted" not in _score(client, _post_session(client, autocorrected))["reasons"]


def test_owner_model_scores_small_deviations_high_and_falls_back_when_not_applicable():
    pytest.importorskip("lightgbm")
    from app.scoring import owner_model
    assert owner_model.loaded()
    keys = owner_model._load()[1]["features"]
    close = owner_model.predict({k: 0.2 for k in keys})
    far = owner_model.predict({k: 4.0 for k in keys})
    assert 0 <= far < 0.5 < close <= 1  # small deviation => high owner match; large => low
    assert owner_model.predict({k: 0.2 for k in keys[:-1]}) is None  # one feature missing (e.g. PIN shorter than 6 keys) => use the old score


def test_owner_model_is_optional(monkeypatch):
    from app.scoring import owner_model
    monkeypatch.setattr(owner_model, "_state", {"m": None})
    assert owner_model.predict({"pin_hold_0": 0.1}) is None and not owner_model.loaded()


def test_challenge_endpoint_issues_signed_phrase(client):
    from app.scoring import challenge
    r = client.get("/v1/challenge", headers=H)
    assert r.status_code == 200 and challenge.verify(r.json()["token"]) == r.json()["phrase"]
    assert client.get("/v1/challenge", headers={"X-API-Key": "sai"}).status_code == 401


def test_participant_registration_stores_email_and_name(client):
    body = {"participant_id": "u_test1", "email": "  Nguyen.An@Example.com ", "full_name": "Nguyễn  Văn An"}
    assert client.post("/v1/participants", json=body, headers=H).json() == {"participant_id": "u_test1"}
    from app.db import Participant, SessionLocal
    with SessionLocal() as db:
        p = db.get(Participant, "u_test1")
        assert (p.email, p.full_name) == ("nguyen.an@example.com", "Nguyễn Văn An")
    # resubmitting the same id updates it, no error
    assert client.post("/v1/participants", json={**body, "full_name": "Nguyễn Văn Bình"}, headers=H).status_code == 200
    # export is not checked here: since 25/11 the collection page writes email + full name into the session meta, so /v1/export contains them (docs/design/data-collection-plan.md)


@pytest.mark.parametrize("bad", [{"email": "khong-phai-email"}, {"full_name": "An 2"}, {"full_name": "A"}, {"participant_id": "a b"}])
def test_participant_rejects_bad_input(client, bad):
    body = {"participant_id": "u_test2", "email": "a@b.vn", "full_name": "Trần Thị Lan", **bad}
    assert client.post("/v1/participants", json=body, headers=H).status_code == 422


def _challenge_session(client, user, token, phrase):
    from tests.synth_vi import type_phrase
    s = human_session(user, OWNER, random.Random(3))
    s["fields"] = [{"name": "challenge", "token": token, "token_status": "ok", "events": type_phrase(phrase, "telex", 1.0)}]
    return _post_session(client, s)


def test_challenge_token_is_single_use(client):
    c = client.get("/v1/challenge", headers=H).json()
    first = _score(client, _challenge_session(client, "tok_u", c["token"], c["phrase"]))
    again = _score(client, _challenge_session(client, "tok_u", c["token"], c["phrase"]))  # the client claims token_status=ok: overwritten
    assert "challenge_token_replayed" not in first["reasons"]
    assert "challenge_token_replayed" in again["reasons"] and again["action"] != "allow"
    forged = _score(client, _challenge_session(client, "tok_u", "abc.def", c["phrase"]))
    assert "challenge_token_replayed" in forged["reasons"]


def test_expired_challenge_token_is_flagged(client):
    import time as _t
    from app.scoring import challenge
    c = challenge.issue(now=_t.time() - 10_000)
    r = _score(client, _challenge_session(client, "tok_exp", c["token"], c["phrase"]))
    assert "challenge_token_replayed" in r["reasons"]


def test_template_freezes_when_drift_is_directional():
    rng = random.Random(3)
    from app.scoring import features

    feats = [features.extract(human_session("u", OWNER, rng)) for _ in range(3)]
    tpl = owner.build_template(feats)
    far = {k: v + 1000 for k, v in feats[0].items()}
    for _ in range(50):
        tpl = owner.update(tpl, far)
    assert tpl["frozen"] and owner.drift(tpl) > owner.FREEZE_DRIFT
    assert owner.update(tpl, feats[1]) is tpl  # frozen: accepts no further sessions


def test_learned_models_load_by_default(client):
    """The submission build must have the learned models running right on a default install (no lightgbm/libgomp needed): /health reports true and the model files are present."""
    from pathlib import Path
    from app.scoring import human_model, owner_model
    models = Path(__file__).parents[1] / "app" / "models"
    for f in ("human_lgbm.txt", "human_lgbm.json", "owner_lgbm.txt", "owner_lgbm.json"):
        assert (models / f).is_file(), f
    assert client.get("/health").json()["models"] == {"human": True, "owner": True}
    assert human_model.loaded() and owner_model.loaded()


def test_open_enrollment_until_finish(client):
    rng = random.Random(41)
    u = "open_u"
    for i in range(5):
        r = client.post(f"/v1/users/{u}/enroll", headers=H, json={
            "session_id": _post_session(client, human_session(u, OWNER, rng)), "keep_open": True})
        assert r.status_code == 200, r.text
    st = r.json()
    assert st["enrolled_sessions"] == 5 and st["template_ready"] and st["enroll_open"]
    assert 0 <= st["consistency"] <= 1
    st = client.post(f"/v1/users/{u}/enroll/finish", headers=H).json()
    assert not st["enroll_open"] and st["enrolled_sessions"] == 5
    sid = _post_session(client, human_session(u, IMPOSTOR, rng))
    assert client.post(f"/v1/users/{u}/enroll", json={"session_id": sid, "keep_open": True}, headers=H).status_code == 409


def test_open_enrollment_auto_closes_at_max(client):
    from app.main import MAX_ENROLL
    rng = random.Random(42)
    u = "max_u"
    for _ in range(MAX_ENROLL):
        st = client.post(f"/v1/users/{u}/enroll", headers=H, json={
            "session_id": _post_session(client, human_session(u, OWNER, rng)), "keep_open": True}).json()
    assert st["enrolled_sessions"] == MAX_ENROLL and not st["enroll_open"]


def test_finish_needs_template(client):
    rng = random.Random(43)
    _post_session(client, human_session("fin_u", OWNER, rng))  # create the user, not enrolled yet
    assert client.post("/v1/users/fin_u/enroll/finish", headers=H).status_code == 400
    assert client.post("/v1/users/nobody_u/enroll/finish", headers=H).status_code == 404


def test_consistency_owner_steadier_than_mixed():
    from tests.synth import IMPOSTOR as IMP
    from app.scoring import features as F
    rng = random.Random(44)
    own = [F.extract(human_session("c", OWNER, rng)) for _ in range(5)]
    mixed = own[:3] + [F.extract(human_session("c", IMP, rng)) for _ in range(2)]
    assert owner.consistency(own[:2]) is None
    assert owner.consistency(own) > owner.consistency(mixed)


def test_account_signup_login_and_unique_email(client):
    body = {"email": " Ha@Example.com ", "password": "matkhau1", "full_name": "  Nguyễn  Hà "}
    r = client.post("/v1/accounts/signup", json=body, headers=H)
    assert r.status_code == 200, r.text
    a = r.json()
    assert a["email"] == "ha@example.com" and a["full_name"] == "Nguyễn Hà" and a["enrolled_sessions"] == 0
    # same email (different case) -> 409
    assert client.post("/v1/accounts/signup", json={**body, "email": "HA@example.com"}, headers=H).status_code == 409
    ok = client.post("/v1/accounts/login", json={"email": "ha@EXAMPLE.com", "password": "matkhau1"}, headers=H)
    assert ok.status_code == 200 and ok.json()["user_id"] == a["user_id"]
    assert client.post("/v1/accounts/login", json={"email": "ha@example.com", "password": "sai-roi"}, headers=H).status_code == 401
    assert client.post("/v1/accounts/login", json={"email": "ai@example.com", "password": "matkhau1"}, headers=H).status_code == 401
    # the account is usable right away for the rhythm enrollment flow
    rng = random.Random(51)
    from tests.test_pin_lock import PIN as PIN6, pin_session  # app accounts need a 6-digit PIN
    st = _enroll(client, a["user_id"], [pin_session(a["user_id"], PIN6, rng) for _ in range(3)])
    assert st["template_ready"]


def test_account_password_is_hashed(client):
    from app.db import Account, SessionLocal
    client.post("/v1/accounts/signup", json={"email": "hash@example.com", "password": "bimat123"}, headers=H)
    with SessionLocal() as db:
        stored = db.get(Account, "hash@example.com").password_hash
    assert "bimat123" not in stored and stored.startswith("scrypt$")


def test_account_signup_validates(client):
    assert client.post("/v1/accounts/signup", json={"email": "khong-phai-email", "password": "matkhau1"}, headers=H).status_code == 422
    assert client.post("/v1/accounts/signup", json={"email": "x@example.com", "password": "123"}, headers=H).status_code == 422
