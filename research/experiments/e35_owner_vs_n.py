"""E35: how owner recognition changes with the number of entries N.

A. StrokePIN (touch), whole system, 5-fold by person (models retrained per fold, code reused from E29): enrol k=2,3,4, test the 5th entry.
B. CMU DSL-StrongPassword (DESKTOP keyboard, proxy only: shows the shape for large N), backend distance (owner.py): enrol the first N reps,
   test reps 200-399 (later days), impostors = first 5 reps of every other person. C. same, plus the backend's template update on later genuine reps.
Run (from backend/): uv run --with pandas --with numpy --with scikit-learn --with lightgbm python ../research/experiments/e35_owner_vs_n.py
"""
import math
from pathlib import Path

HERE = Path(__file__).parent
# reuse E29's data loading, per-fold training and decide(); everything from GROUPS on is E29's own run
exec((HERE / "e29_cv_end_to_end.py").read_text(encoding="utf-8").split("GROUPS = [")[0])
import pandas as pd  # noqa: E402

L = ["# E35 — owner recognition against the number of entries N", "",
     "## A. StrokePIN (touch), whole system, known recipient", "",
     "97 people, all PINs with 5 entries; the 5th entry is always the test. 95% CI by bootstrap over people. "
     "The impostor is another person on another phone (device noise helps the system).", "",
     "| entries enrolled | rule | owner passes silently | impostor gets through |", "|---|---|---|---|"]


def boot(per):
    """per: person -> list of 0/1. Pooled rate with a bootstrap CI over people."""
    ids = sorted(per); s = np.array([sum(per[u]) for u in ids]); n = np.array([len(per[u]) for u in ids])
    g = np.random.default_rng(35); i = g.integers(0, len(ids), (500, len(ids)))
    lo, hi = np.quantile(s[i].sum(1) / n[i].sum(1), [0.025, 0.975])
    return f"{100 * s.sum() / n.sum():.0f}% [{100 * lo:.0f}, {100 * hi:.0f}]"


R = defaultdict(list)  # (k, who) -> [(user, risk, human, owner)]
us = USERS[:]; random.Random(SEED).shuffle(us)
for fi in range(FOLDS):
    test = set(us[fi::FOLDS]); rest = [u for u in us if u not in test]
    train_human(rest[12:], rest[:12]); train_owner(rest[12:], rest[:12])
    print(f"fold {fi + 1}/{FOLDS}", flush=True)
    for (u, pin), ents in by.items():
        if u not in test or len(ents) < 5:
            continue
        es = ents[:]; rng.shuffle(es)
        others = rng.sample([e for e in by_pin[pin] if e["user"] != u], 2)
        for k in (2, 3, 4):
            tpl = owner.build_template([e["f"] for e in es[:k]]); hist = [e["f"] for e in es[:k]]
            for who, raw, f in [("owner", es[4]["session"], es[4]["f"])] + [("imp", {**e["session"], "user_id": u}, e["f"]) for e in others]:
                risk, _, h, o = decide(raw, f, tpl, hist, False)
                R[k, who].append((u, risk, h, o))
for k in (2, 3, 4):
    for name, a, gates in (("slides (A 0.25)", 0.25, False), ("live (A 0.35 + gates)", 0.35, True)):
        cells = []
        for who in ("owner", "imp"):
            per = defaultdict(list)
            for u, risk, h, o in R[k, who]:
                per[u].append(fusion.decide(risk, h, o, a, 0.55, gates) == "allow")
            cells.append(boot(per))
        L.append(f"| {k} | {name} | " + " | ".join(cells) + " |")
print("\n".join(L), flush=True)

# B + C: CMU DSL
d = pd.read_csv(ROOT / "research/data/DSL-StrongPasswordData.csv")
H = [c for c in d.columns if c.startswith("H.")]; UD = [c for c in d.columns if c.startswith("UD.")]


def feats(row):
    f = {f"pin_hold_{i}": 1000 * row[i] for i in range(len(H))}
    f |= {f"pin_flight_{i}": 1000 * row[len(H) + i] for i in range(len(UD))}
    f["pin_total"] = 1000 * sum(row)
    return f


D = {s: [feats(r) for r in g.sort_values(["sessionIndex", "rep"])[H + UD].to_numpy()] for s, g in d.groupby("subject")}
within = {s: {k: np.var([f[k] for f in v[:50]], ddof=1) for k in v[0]} for s, v in D.items()}


def dist(f, tpl):
    return float(np.mean([abs(v) for v in owner.score(f, tpl)[1].values()]))


def run(n, updates):
    gen, imp = {}, {}
    for s, v in D.items():
        # population prior from the OTHER people only
        owner._PRIOR = {"within_var": {k: float(np.mean([w[k] for t, w in within.items() if t != s])) for k in v[0]}, "n_taps": len(H), "nu": 5}
        tpl = owner.build_template(v[:n])
        for f in v[n:n + updates]:  # the backend's rule: learn only from a confident match
            if 1 / (1 + math.exp(min(2.0 * (dist(f, tpl) - 2.0), 700))) >= 0.8:
                tpl = owner.update(tpl, f)
        gen[s] = [dist(f, tpl) for f in v[200:]]
        imp[s] = [dist(f, tpl) for t, w in D.items() if t != s for f in w[:5]]
    pooled = np.concatenate(list(imp.values()))
    out = [boot({s: [x <= np.quantile(pooled, far) for x in g] for s, g in gen.items()}) for far in (0.10, 0.20)]
    g = np.concatenate(list(gen.values()))
    ts = np.quantile(np.r_[g, pooled], np.linspace(0, 1, 500))
    frr = np.array([(g > t).mean() for t in ts]); fa = np.array([(pooled <= t).mean() for t in ts]); i = np.argmin(abs(frr - fa))
    return out + [f"{100 * (frr[i] + fa[i]) / 2:.1f}%"]


cols = "| owner accepted when 10% of impostors get through | owner accepted when 20% get through | EER |"
L += ["", "## B. CMU keyboard (proxy, NOT touch): enrol N entries", "", "51 people, backend distance and prior; no learned model.", "",
      "| N enrolled " + cols, "|---|---|---|---|"]
for n in (3, 5, 10, 25, 50, 100, 200):
    L.append(f"| {n} | " + " | ".join(run(n, 0)) + " |"); print(L[-1], flush=True)
L += ["", "## C. CMU keyboard: enrol N, then T later transfers with the backend's template update", "",
      "| N enrolled | T transfers " + cols, "|---|---|---|---|---|"]
for n in (3, 10):
    for t in (0, 20, 50, 150):
        L.append(f"| {n} | {t} | " + " | ".join(run(n, t)) + " |"); print(L[-1], flush=True)
(ROOT / "research/results/e35_owner_vs_n.md").write_text("\n".join(L) + "\n", encoding="utf-8")
