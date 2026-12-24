"""Friction budget: the bank says what share of genuine transfers may be interrupted, per transaction group; the threshold follows (E36).

Split conformal, one threshold per group (Mondrian). Holds for new customers only if they resemble the calibration ones; one person's sessions
are dependent, so check the interrupted share on other people before trusting it.
"""
import json
import math
from pathlib import Path

TABLE = json.loads((Path(__file__).parent / "budget_table.json").read_text(encoding="utf-8"))
# The door: the PIN after three failed face scans. A wrong suspicion costs the owner one copied sentence.
# Threshold from the "known recipient" table, i.e. the entry alone. Not measured on people who have just failed a face scan.
DOOR_BUDGET = 0.15
# The vault asks no PIN, it reuses the door's score. Only a large transfer to a new recipient gets a stricter cut; elsewhere the door has decided.
VAULT_BUDGET = 0.25


def threshold(owner_risks: list[float], alpha: float) -> float:
    """Conformal quantile: a genuine transfer from the same population is above it with probability <= alpha. inf = too few samples."""
    if not 0 < alpha < 1:
        raise ValueError("budget must be between 0 and 1")
    n = len(owner_risks)
    k = math.ceil((n + 1) * (1 - alpha))
    return sorted(owner_risks)[k - 1] if k <= n else math.inf


def group(new_recipient: bool, high_value: bool) -> str:
    return f"{'new' if new_recipient else 'known'}/{'high' if high_value else 'ordinary'}"


def lookup(new_recipient: bool, alpha: float) -> float:
    """Threshold from the shipped StrokePIN table (budgets in steps of 1%, rounded down = at most the budget asked for)."""
    pct = max(1, min(30, int(alpha * 100 + 1e-9)))
    return TABLE["thresholds"]["new" if new_recipient else "known"][str(pct)]
