"""E39: data for the "touch signature" figure of the VNPT proposal, and a duplicate check on StrokePIN.

Two people (A = user66, B = user80) enter the same PIN 112233. Taken from the raw data, nothing simulated:
  rhythm: hold time per key and gap between keys, all sitting entries of that PIN;
  touch offset: tap position minus key centre, in key widths / heights, all sitting entries of all PINs (at most 14 taps per key, first in file order).
Key centres are NOT in StrokePIN. They are the regular 3x4 grid that best fits each person's own median touch per key, so a constant shift of the
whole hand is removed and only the per-key pattern is left. The pair was picked by hand because the difference is easy to see; it is an
illustration, not a measurement. Median figures over all people are printed for context.
Run: uv run --with numpy --with pandas python research/experiments/e39_touch_signature.py
"""
import collections, json
from pathlib import Path
import numpy as np
from strokepin_loader import load

A, B, PIN = "user66", "user80", "112233"
KEY = {**{str(i + 1): (i % 3, i // 3) for i in range(9)}, "0": (1, 3)}
by = collections.defaultdict(list)
for s in load(): by[s["user"]].append(s)

sig = collections.defaultdict(list)
for u, ss in by.items(): sig[tuple((round(t["t_up"], 3), t["x"], t["y"]) for s in ss for t in s["session"]["pin_taps"])].append(u)
dup = [v for v in sig.values() if len(v) > 1]


def offsets(ss):
    T = [(t["key"], t["x"], t["y"]) for s in ss for t in s["session"]["pin_taps"]]
    med = {k: np.median([[x, y] for a, x, y in T if a == k], axis=0) for k in KEY}
    gx, gy = np.polyfit([KEY[k][0] for k in KEY], [med[k][0] for k in KEY], 1), np.polyfit([KEY[k][1] for k in KEY], [med[k][1] for k in KEY], 1)
    return {k: np.array([[(x - np.polyval(gx, KEY[k][0])) / gx[0], (y - np.polyval(gy, KEY[k][1])) / gy[0]] for a, x, y in T if a == k]) for k in KEY}


def timing(ss):
    P = [s["session"]["pin_taps"] for s in ss if s["pin"] == PIN]
    return P, np.array([[t["t_up"] - t["t_down"] for t in e] for e in P]), np.array([[b["t_down"] - a["t_up"] for a, b in zip(e, e[1:])] for e in P])


out = {}
for n, u in (("a", A), ("b", B)):
    o = offsets(by[u]); P, h, g = timing(by[u])
    out[n] = {"user": u, "taps": [[[round(t["t_down"]), round(t["t_up"])] for t in e] for e in P], "hold_ms": round(float(h.mean())), "gap_ms": round(float(g.mean())),
              "offset": {k: v[:14].round(3).tolist() for k, v in o.items()}, "offset_mean": {k: v.mean(0).round(3).tolist() for k, v in o.items()}}
root = Path(__file__).parents[1] / "results"
(root / "e39_touch_signature.json").write_text(json.dumps(out, separators=(",", ":")))
hold = [timing(ss)[1].mean() for u, ss in by.items() if u != "user77" and timing(ss)[0]]; gap = [timing(ss)[2].mean() for u, ss in by.items() if u != "user77" and timing(ss)[0]]
q = lambda v: f"median {np.median(v):.0f} ms, 5th to 95th percentile {np.quantile(v, .05):.0f} to {np.quantile(v, .95):.0f}"  # noqa: E731
md = f"""# E39: touch signature example and a duplicate in StrokePIN

Produced by `e39_touch_signature.py`; the figure data is `e39_touch_signature.json` (derived from StrokePIN, CC BY-NC-SA 4.0).

| Person | entries of {PIN} | mean hold | mean gap |
|---|---|---|---|
| A ({A}) | {len(out['a']['taps'])} | {out['a']['hold_ms']} ms | {out['a']['gap_ms']} ms |
| B ({B}) | {len(out['b']['taps'])} | {out['b']['hold_ms']} ms | {out['b']['gap_ms']} ms |

All people, same PIN ({len(hold)} people): hold {q(hold)}; gap {q(gap)}. The pair is an illustration picked by hand, not a measurement.

## Duplicate person

Files with identical touch data (same times and coordinates, different session ids): {dup}. StrokePIN therefore holds {len(by) - sum(len(v) - 1 for v in dup)} distinct people, not {len(by)}.
E36 was recomputed without the scores of `user77` (models not retrained): stranger stopped at budgets 5/10/15/20% = 48/66/73/80%, the same as before after rounding;
every other rounded figure moves by at most 1 point. Experiments before E39 say "97 people"; read it as 96 distinct people. Submission text says 96.
Not checked: the effect of retraining without the duplicate, which could sit in the training and test folds at the same time (1 person of 96).
"""
(root / "e39_touch_signature.md").write_text(md); print(md)
