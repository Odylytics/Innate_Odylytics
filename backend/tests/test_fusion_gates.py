"""Two gates (NHIP_GATES, on by default since 01/12): each score is also its own gate; a gate can only turn an allow into a step_up."""

import random

# tests.test_api first: it points the app at a temporary database and test keys before app.main is imported
from tests.test_api import H, _post_session, client  # noqa: F401, I001  (client is a fixture)
from app import main  # noqa: E402
from app.scoring import fusion  # noqa: E402
from tests.synth import IMPOSTOR, human_session  # noqa: E402
from tests.test_pin_lock import PIN, make_account  # noqa: E402


def test_gates_are_on_by_default_and_off_restores_the_sum():
    # 01/12 case: someone else typed a friend's PIN, human 88%, owner 23%, saved contact: the sum alone lets it through
    assert fusion.GATES is True
    risk = fusion.fuse(0.88, 0.23, False, 0.0)[0]
    assert fusion.decide(risk, 0.88, 0.23, gates=False) == "allow"


def test_owner_gate_steps_up_a_low_owner_match():
    risk, action, _ = fusion.fuse(0.88, 0.23, False, 0.0)
    assert fusion.decide(risk, 0.88, 0.23, gates=True) == "step_up"


def test_human_gate_steps_up_signs_of_a_machine():
    # human 40%, owner 95%: the sum (0.26) allows; the human gate asks for the extra check
    risk = fusion.fuse(0.40, 0.95, False, 0.0)[0]
    assert fusion.decide(risk, 0.40, 0.95, gates=False) == "allow"
    assert fusion.decide(risk, 0.40, 0.95, gates=True) == "step_up"


def test_gates_pass_the_owner_and_never_hold_alone():
    risk = fusion.fuse(0.90, 0.60, False, 0.0)[0]
    assert fusion.decide(risk, 0.90, 0.60, gates=True) == "allow"
    risk = fusion.fuse(0.90, None, False, 0.0)[0]  # no template: no owner gate
    assert fusion.decide(risk, 0.90, None, gates=True) == "allow"
    risk = fusion.fuse(0.60, 0.0, False, 0.0)[0]  # both gates failed, the sum stays under B: an extra check, not a hold
    assert fusion.decide(risk, 0.60, 0.0, gates=True) == "step_up"


def test_holds_are_unchanged():
    assert fusion.decide(0.20, 0.29, 0.99, gates=True) == "hold"  # clearly a machine
    assert fusion.decide(0.60, 0.80, 0.10, gates=True) == "hold"  # risk above B


def test_switch_reaches_fuse(monkeypatch):
    assert fusion.fuse(0.88, 0.23, False, 0.0)[1] == "step_up"
    monkeypatch.setattr(fusion, "GATES", False)
    assert fusion.fuse(0.88, 0.23, False, 0.0)[1] == "allow"


def test_health_reports_the_gates(client):
    assert client.get("/health").json()["gates"] is True


def test_api_uses_the_gates(client, monkeypatch):
    """Through /score: someone else types the owner's PIN with their own rhythm; with the gates on, a low owner match is never allowed."""
    monkeypatch.setattr(main.mailer, "send_otp", lambda *a, **k: True)
    rng = random.Random(5)
    uid = make_account(client, "gates@example.com", rng)
    s = human_session(uid, IMPOSTOR, rng)
    base, taps, t = s["pin_taps"], [], 0.0
    for i, d in enumerate(PIN):  # the right PIN, typed with the impostor's holds, gaps and offsets
        b = base[i % len(base)]
        taps.append({**b, "key": d, "t_down": t, "t_up": t + b["t_up"] - b["t_down"]})
        t += b["t_up"] - b["t_down"] + 260.0
    sid = _post_session(client, {**s, "pin_taps": taps})
    assert client.post(f"/v1/users/{uid}/pin/verify", json={"session_id": sid}, headers=H).json()["ok"]
    r = client.post(f"/v1/sessions/{sid}/score", json={"amount": 100000}, headers=H).json()
    assert r["owner_match"] < fusion.OWNER_GATE
    assert r["action"] == fusion.decide(r["risk_score"], r["human_score"], r["owner_match"], gates=True) != "allow"
