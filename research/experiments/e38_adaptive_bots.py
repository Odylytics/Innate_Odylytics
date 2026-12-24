"""E38: harden the human/bot model against template-aware bots and noisy replay (the weak point of E27/E29).

Three models, 5-fold CV by person on StrokePIN, bots from the team generator plus the adaptive ones:
  current    = 27 session-only features, trained on tactics 1-4 (what the product does)
  adversarial = same features, also trained on template-aware bots (scale 0.75-1.25) and replay +-10..30%
  +history   = adversarial + 7 features comparing the session with the account's 3 enrolment entries (too close to one entry, too typical, ...)
Tested on attackers NOT in training: another noise shape (log-normal), a shared speed factor, scale 0.5, replay +-20% with a tempo change, a bot that averages.
Threshold: 5% of validation people's sessions flagged. Attackers know the same 3 entries as the server (worst case).
Run (from backend/): uv run --with pandas --with numpy --with lightgbm --with scikit-learn python ../research/experiments/e38_adaptive_bots.py
"""
import copy, math, random, sys
from multiprocessing import Pool
from collections import defaultdict
from pathlib import Path

import lightgbm as lgb
import numpy as np

ROOT = Path(__file__).parents[2]
sys.path[:0] = [str(ROOT / "backend"), str(ROOT / "attacker"), str(Path(__file__).parent)]
from app.scoring import bot_features  # noqa: E402
from nhip_attacker import tactics  # noqa: E402
import strokepin_loader  # noqa: E402

SEED, FOLDS, BOOT = 38, 5, 300
rng = random.Random(SEED)
NAMES = [n for n in bot_features.FEATURE_NAMES if n not in bot_features.CONTACT_FEATURES and not n.startswith(("fld_", "swipe_", "first_"))]
S = strokepin_loader.load(); by = defaultdict(list)
for e in S: by[(e["user"], e["pin"])].append(e["session"])
USERS = sorted({e["user"] for e in S}); random.Random(SEED).shuffle(USERS)


def arr(s):
    """Session -> (hold, flight, dx, dy) per tap."""
    t = sorted(s["pin_taps"], key=lambda t: t["t_down"])
    return (np.array([x["t_up"] - x["t_down"] for x in t]), np.array([b["t_down"] - a["t_up"] for a, b in zip(t, t[1:])]),
            np.array([(x["x"] - x["key_cx"]) / x["key_w"] for x in t]), np.array([(x["y"] - x["key_cy"]) / x["key_h"] for x in t]))


def build(base, h, f, dx, dy):
    s = copy.deepcopy(base); t = 0.0; s["pin_taps"].sort(key=lambda t: t["t_down"])
    for i, x in enumerate(s["pin_taps"]):
        x["x"], x["y"] = x["key_cx"] + dx[i] * x["key_w"], x["key_cy"] + dy[i] * x["key_h"]
        x["t_down"] = t; x["t_up"] = t + max(h[i], 15.0); t = x["t_up"] + (max(f[i], 10.0) if i < len(f) else 0)
    return s


def mimic(enr, scale, shape="gauss", tempo=0.0):
    A = [np.array(v) for v in zip(*map(arr, enr))]; g = np.random.default_rng(rng.getrandbits(32)); k = math.exp(g.normal(0, tempo)) if tempo else 1.0
    out = []
    for j, v in enumerate(A):
        m, sd = v.mean(0), np.maximum(v.std(0) * scale, 1e-3)
        x = m * np.exp(g.normal(0, 1, len(m)) * sd / np.maximum(abs(m), 1)) if shape == "lognormal" and j < 2 else g.normal(m, sd)
        out.append(x * k if j < 2 else x)
    return build(enr[0], *out)


def noisy(enr, n, tempo=0.0):
    h, f, dx, dy = arr(rng.choice(enr)); g = np.random.default_rng(rng.getrandbits(32)); r = max(.02, .4 * n); k = math.exp(g.normal(0, tempo)) if tempo else 1.0
    return build(enr[0], h * k * g.uniform(1 - n, 1 + n, len(h)), f * k * g.uniform(1 - n, 1 + n, len(f)), dx + g.uniform(-r, r, len(dx)), dy + g.uniform(-r, r, len(dy)))


SEEN = {"template-aware, Gaussian, scale 0.75-1.25": lambda e: mimic(e, rng.uniform(.75, 1.25)), "replay +-10..30%": lambda e: noisy(e, rng.uniform(.1, .3))}
UNSEEN = {"template-aware, scale 0.5": lambda e: mimic(e, .5), "template-aware, log-normal": lambda e: mimic(e, 1, "lognormal"),
          "template-aware, shared speed factor": lambda e: mimic(e, 1, tempo=.12), "average of the 3 entries": lambda e: mimic(e, .15), "replay +-20% + speed change": lambda e: noisy(e, .2, .1)}


def hist(s, enr):
    a, E = arr(s), [arr(e) for e in enr]; T = lambda v: np.r_[v[0], v[1]]; O = lambda v: np.r_[v[2], v[3]]  # noqa: E731,E741
    t, M = T(a), np.array([T(e) for e in E]); o, N = O(a), np.array([O(e) for e in E])
    rel = np.abs(M - t) / np.maximum(np.abs(M), 30); od = np.abs(N - o); mu = np.abs(M.mean(0) - t) / np.maximum(np.abs(M.mean(0)), 30)
    c = [np.corrcoef(m, t)[0, 1] for m in M]
    return [np.median(rel, 1).min(), rel.max(1).min(), np.median(mu), mu.max(), od.mean(1).min(), np.abs(N.mean(0) - o).mean(), max(c)]


def vec(s, enr): f = bot_features.extract(s); return [f[n] for n in NAMES] + hist(s, enr)


def fit(H, B):
    X = np.vstack([H, B]); y = np.r_[np.ones(len(H)), np.zeros(len(B))]; w = np.r_[np.ones(len(H)), np.full(len(B), len(H) / len(B))]
    return lgb.LGBMClassifier(n_estimators=250, learning_rate=.05, num_leaves=15, min_child_samples=20, subsample=.8, subsample_freq=1, colsample_bytree=.8,
                              reg_lambda=1., random_state=SEED, verbose=-1, n_jobs=1).fit(X, y, sample_weight=w)


nS = len(NAMES); MODELS = ["current", "adversarial", "+history"]


def fold(fi):
    """One fold in its own process, with its own seed (the result does not depend on the number of processes)."""
    R = defaultdict(list); rng.seed(SEED * 100 + fi)
    te = set(USERS[fi::FOLDS]); rest = [u for u in USERS if u not in te]; val, tr = set(rest[:14]), set(rest[14:])
    data = {k: [] for k in ("tr", "val", "te")}
    for (u, _p), es in by.items():
        if len(es) >= 4:
            es = es[:]; rng.shuffle(es); data["te" if u in te else "val" if u in val else "tr"].append((u, es[:3], es[3:]))
    pool = [s for _, a, b in data["tr"] for s in a + b][:600]; pins = sorted({e["pin"] for e in S})
    H = {k: np.array([vec(s, enr) for u, enr, g in v for s in g]) for k, v in data.items()}
    base = {t: (lambda e, t=t: tactics.generate(t, "victim", "".join(x["key"] for x in e[0]["pin_taps"]), pool, rng)) for t in (1, 2, 3, 4)}
    make = lambda f, k, m: np.array([vec({**f(enr), "swipes": [], "screens": []}, enr) for _, enr, _ in data[k] for _ in range(m)])  # noqa: E731
    B0 = np.vstack([make(f, "tr", 1) for f in base.values()]); B1 = np.vstack([B0] + [make(f, "tr", 3) for f in SEEN.values()])
    ms = {"current": (fit(H["tr"][:, :nS], B0[:, :nS]), nS), "adversarial": (fit(H["tr"][:, :nS], B1[:, :nS]), nS), "+history": (fit(H["tr"], B1), nS + 7)}
    who = [u for u, _, g in data["te"] for _ in g]; tw = [u for u, _, _ in data["te"]]
    tests = {"owner wrongly flagged": (H["te"], who), **{f"tactic {t}": (make(f, "te", 1), tw) for t, f in base.items()},
             **{f"{n} (seen in training)": (make(f, "te", 1), tw) for n, f in SEEN.items()}, **{f"{n} (UNSEEN)": (make(f, "te", 1), tw) for n, f in UNSEEN.items()}}
    for mn, (m, c) in ms.items():
        thr = np.quantile(m.predict_proba(H["val"][:, :c])[:, 1], .05)
        for tn, (X, w) in tests.items(): R[(tn, mn)] += list(zip(w, m.predict_proba(X[:, :c])[:, 1] < thr))
    return R


def ci(v):
    d = defaultdict(list)
    for u, x in v: d[u].append(x)
    a = np.array([(sum(x), len(x)) for x in d.values()]); r = np.random.default_rng(0); b = a[r.integers(0, len(a), (BOOT, len(a)))].sum(1); lo, hi = np.quantile(b[:, 0] / b[:, 1], [.025, .975])
    return f"{100 * a[:, 0].sum() / a[:, 1].sum():.0f}% [{100 * lo:.0f}, {100 * hi:.0f}]"


R = defaultdict(list)
with Pool(4) as pool_:
    for r_ in pool_.map(fold, range(FOLDS)):
        for k_, v_ in r_.items(): R[k_] += v_
L = ["# E38: hardening the human/bot model against template-aware bots", "", "Produced by `e38_adaptive_bots.py`. People: StrokePIN (97, 5-fold CV by person). Bots: the team's own generators, so these are SIMULATED attacks.",
     "Share of sessions flagged as a machine at a threshold set for 5% of validation people's sessions. Human/bot model alone, without the owner model, the replay rule or the gates. Brackets: 95% bootstrap by person.", "",
     "| Session | " + " | ".join(MODELS) + " |", "|---|---|---|---|"]
for tn in dict.fromkeys(k[0] for k in R): L.append(f"| {tn} | " + " | ".join(ci(R[(tn, m)]) for m in MODELS) + " |")
(ROOT / "research/results/e38_adaptive_bots.md").write_text("\n".join(L) + "\n", encoding="utf-8"); print("\n".join(L))
