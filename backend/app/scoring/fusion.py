"""Model 3: fuse risk with a weighted sum. All inputs are already in [0,1]."""

import math
import os
from statistics import median

WEIGHTS = {"bot": 0.40, "owner": 0.35, "new_recipient": 0.15, "amount": 0.10}
THRESHOLD_A = float(os.environ.get("NHIP_THRESHOLD_A", 0.35))  # < A -> allow
THRESHOLD_B = float(os.environ.get("NHIP_THRESHOLD_B", 0.55))  # > B -> hold
HUMAN_HOLD = 0.3  # if it is clearly a machine, hold the order regardless of the other signals
# Two gates (01/12, ON by default since 01/12, NHIP_GATES=off restores the sum alone): besides the sum, each score is its own gate.
# Both cut-offs are the models' operating points (human_model / owner_model map the point where ~5% of real people / owner
# entries are flagged to 0.5). Not measured end to end yet: E29 prints an off/on table.
GATES = os.environ.get("NHIP_GATES", "on") != "off"
HUMAN_GATE = 0.5
OWNER_GATE = 0.5


def amount_anomaly(amount: float, history: list[float]) -> float:
    """0 when equal to the historical median, 1 when >= 10 times it. No history -> 0."""
    past = [a for a in history if a > 0]
    if amount <= 0 or not past:
        return 0.0
    return min(max(math.log10(amount / median(past)), 0.0), 1.0)


def fuse(human: float, owner: float | None, new_recipient: bool, amount_anom: float) -> tuple[float, str, dict]:
    parts = {
        "bot": WEIGHTS["bot"] * (1 - human),
        "owner": WEIGHTS["owner"] * (1 - (0.5 if owner is None else owner)),
        "new_recipient": WEIGHTS["new_recipient"] * float(new_recipient),
        "amount": WEIGHTS["amount"] * amount_anom,
    }
    risk = sum(parts.values())
    return risk, decide(risk, human, owner), parts


def decide(risk: float, human: float, owner: float | None, a: float | None = None, b: float | None = None,
           gates: bool | None = None) -> str:
    """allow | step_up | hold. The sum decides; with the gates on, a transfer the sum would allow is still stepped up when
    human < HUMAN_GATE (signs of a machine) or owner < OWNER_GATE (rhythm unlike the owner's; no template = no owner gate).
    A gate alone never holds: a hold locks app accounts and each gate wrongly flags ~5% of real owners; only HUMAN_HOLD and the
    sum hold. a, b, gates default to THRESHOLD_A, THRESHOLD_B, GATES (overridden by research sweeps)."""
    a = THRESHOLD_A if a is None else a
    b = THRESHOLD_B if b is None else b
    gates = GATES if gates is None else gates
    if human < HUMAN_HOLD or risk > b:
        return "hold"
    if risk >= a:
        return "step_up"
    if gates and (human < HUMAN_GATE or (owner is not None and owner < OWNER_GATE)):
        return "step_up"
    return "allow"
