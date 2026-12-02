"""E34: calibrate the step-up typing threshold (`typing_rhythm.MAX_DIST`, `SD_FLOOR`) on real phone typing (Aalto, English, copied sentences).

Uses the BACKEND functions (`typing_rhythm.features/profile/distance`) so it measures exactly what /typing/verify runs: whole sentences,
key events only, 3 enrolled sentences, scaled Manhattan distance, no population prior.
Per person: 3 random sentences = profile; 2 other own sentences = the owner's two tries; 2 sentences of each of 10 other people = an
impostor's two tries (a PIN-knowing impostor typing the sentence themselves). The app locks after 2 misses, so the key numbers are
"owner locked" = both own tries miss, and "impostor through" = either impostor try passes. CI: bootstrap by person.
Limits: English copied sentences (the app now shows English sentences, E34 branch), no Vietnamese data; one session per person in Aalto,
so enrol and verify come from the same sitting (real step-ups come days later: the owner numbers here are OPTIMISTIC).
Needs research/data/aalto_note_events.jsonl (aalto_note_extract.py). Run: uv run --project backend python -I research/experiments/e34_typing_threshold.py
"""

import json
import random
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "backend"))
from app.scoring import typing_rhythm as tr  # noqa: E402

SEED, K, N_IMP, BOOT, N_PEOPLE = 0, tr.ENROLL_N, 10, 200, 1000
MIN_K, MAX_K = 25, 60  # whole sentences of about the app's length (English sentences have 31-36 keys)
FLOORS = (0.05, 0.10, 0.15, 0.20, 0.25)
GRID = np.round(np.arange(0.6, 3.01, 0.05), 2)
rng = random.Random(SEED)

by_p: dict[str, list[list[float]]] = {}
for line in open(ROOT / "research/data/aalto_note_events.jsonl", encoding="utf-8"):
    r = json.loads(line)
    ev = [{"t": e[0], "kind": e[1]} for e in r["events"]]
    nk = sum(e["kind"] == "key" for e in ev)
    if MIN_K <= nk <= MAX_K and (f := tr.features(ev)) is not None:
        by_p.setdefault(r["participant"], []).append(f)
people = sorted(p for p, v in by_p.items() if len(v) >= K + 2)
rng.shuffle(people)
people = people[:N_PEOPLE]
print(f"{len(people)} people with >= {K + 2} sentences of {MIN_K}-{MAX_K} keys")

# fixed draw (same split for every floor and threshold)
draw = {}
for p in people:
    idx = list(range(len(by_p[p]))); rng.shuffle(idx)
    others = rng.sample([q for q in people if q != p], N_IMP)
    imp = [[by_p[q][i] for i in rng.sample(range(len(by_p[q])), 2)] for q in others]
    draw[p] = ([by_p[p][i] for i in idx[:K]], [by_p[p][i] for i in idx[K:K + 2]], imp)


def dists(floor):
    """per person: (owner try 1, owner try 2), [(impostor try 1, try 2)] distances."""
    tr.SD_FLOOR = floor
    out = {}
    for p, (enr, gen, imp) in draw.items():
        mu, sd = tr.profile(enr)
        out[p] = (np.array([tr.distance(f, mu, sd) for f in gen]), np.array([[tr.distance(f, mu, sd) for f in pair] for pair in imp]))
    return out


def rates(d, ps, t):
    """single-try FRR, single-try FAR, owner locked (both tries miss), impostor through in 2 tries."""
    g = np.array([d[p][0] for p in ps]); i = np.concatenate([d[p][1] for p in ps])
    return np.array([(g[:, 0] > t).mean(), (i[:, 0] <= t).mean(), (g > t).all(1).mean(), (i <= t).any(1).mean()])


def ci(d, t):
    est = rates(d, people, t)
    bs = np.array([rates(d, [rng.choice(people) for _ in people], t) for _ in range(BOOT)])
    return est, np.quantile(bs, 0.025, 0), np.quantile(bs, 0.975, 0)


def pct(x):
    return f"{100 * x:.1f}%"


def row(d, t, label=""):
    e, lo, hi = ci(d, t)
    return f"| {label}{t:.2f} | " + " | ".join(f"{pct(e[k])} [{pct(lo[k])}, {pct(hi[k])}]" for k in range(4)) + " |"


L = ["# E34: calibrating the step-up typing threshold on real phone typing (Aalto, English)", "",
     f"{len(people)} people, sentences of {MIN_K}-{MAX_K} keys, backend `typing_rhythm` functions (3-sentence profile, scaled Manhattan, no prior). "
     f"Owner: 2 own sentences not in the profile. Impostor: 2 sentences of each of {N_IMP} other people. 95% CI by person (bootstrap {BOOT}).",
     "**Enrol and verify come from the same sitting** (Aalto has one session per person): real owners a few days later will miss more often.", "",
     "Columns: one try (FRR = owner rejected, FAR = impostor accepted) and the app's rule of 2 tries (owner locked = both miss; impostor through = either passes).", ""]

# (1) sd floor: EER-like summary at owner single-try FRR 5% for each floor
L += ["## (1) sd floor (threshold set so one owner try is rejected 5%)", "", "| SD_FLOOR | threshold | FAR one try | impostor through in 2 tries | owner locked |", "|---|---|---|---|---|"]
best = None
for fl in FLOORS:
    d = dists(fl)
    g = np.concatenate([d[p][0] for p in people])
    t = float(np.quantile(g, 0.95))
    e = rates(d, people, t)
    L.append(f"| {fl:.2f} | {t:.2f} | {pct(e[1])} | {pct(e[3])} | {pct(e[2])} |")
    if best is None or e[3] < best[1]:
        best = (fl, e[3])
L += ["", f"Lowest impostor-through at equal owner FRR: SD_FLOOR = {best[0]:.2f}.", ""]

# (2) threshold sweep at the current floor and at the best floor
HEAD = ["| MAX_DIST | FRR one try | FAR one try | owner locked (2 tries) | impostor through (2 tries) |", "|---|---|---|---|---|"]
for fl in sorted({0.15, best[0]}):  # 0.15 = the current SD_FLOOR
    d = dists(fl)
    L += [f"## (2) Threshold sweep, SD_FLOOR = {fl:.2f}", ""] + HEAD + [row(d, t) for t in (0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.5)]
    g = np.concatenate([d[p][0] for p in people]); i = np.concatenate([d[p][1] for p in people]).ravel()
    lock = {t: (np.array([d[p][0] for p in people]) > t).all(1).mean() for t in GRID}
    points = [("owner one try rejected 5%: ", float(np.quantile(g, 0.95))), ("owner one try rejected 10%: ", float(np.quantile(g, 0.90))),
              ("owner locked <= 1%: ", min((t for t in GRID if lock[t] <= 0.01), default=float(GRID[-1]))),
              ("owner locked <= 2%: ", min((t for t in GRID if lock[t] <= 0.02), default=float(GRID[-1]))),
              ("EER one try: ", float(GRID[np.argmin([abs((g > t).mean() - (i <= t).mean()) for t in GRID])]))]
    L += ["", "Operating points:", ""] + HEAD + [row(d, t, name) for name, t in points] + [""]

(ROOT / "research/results/e34_typing_threshold.md").write_text("\n".join(L) + "\n", encoding="utf-8")
print("\n".join(L))
