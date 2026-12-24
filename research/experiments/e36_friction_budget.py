"""E36: friction budget (split-conformal threshold per context) and cause routing, on the E29 score dump (StrokePIN, 97 people).

Question 1: can a bank say "bother at most alpha of genuine transfers" and get it, for known AND new recipients, instead of one fixed threshold?
  The challenge threshold is the conformal quantile of the owners' risk among CALIBRATION people, one threshold per context (Mondrian).
  Evaluated on other people (random 50/50 split by person, 300 splits). Sessions of one person are dependent and scores come from 5 fold
  models, so exchangeability is approximate: the guarantee is checked empirically, not assumed.
Question 2: of the sessions that are stopped, is the suspected CAUSE (machine / other person) the right one? (cause decides the next check)
Question 3: impostor success if the challenge is a face check, for ASSUMED face error rates (NOT measured, VNPT eKYC is not integrated yet).
Input: E29_DUMP pickle from e29_cv_end_to_end.py. Run: uv run --with numpy python research/experiments/e36_friction_budget.py DUMP.pkl
"""
import pickle, sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).parents[2]; sys.path.insert(0, str(ROOT / "backend"))
from app.scoring import fusion  # noqa: E402

R = pickle.load(open(sys.argv[1], "rb"))  # our own file: g -> [(user, risk_known, risk_new, human, owner, fold)]
G = {g: (np.array([r[0] for r in v]), np.array([r[1:5] for r in v], dtype=float)) for g, v in R.items()}
OWN, IMP = list(G)[:2]; ATT = list(G)[1:]
CTX = {"known": 0, "new": 1}; rng = np.random.default_rng(36); USERS = np.unique(G[OWN][0]); N = 300
pc = lambda x: f"{100 * x:.0f}%"  # noqa: E731
ci = lambda v: f"{100 * np.mean(v):.0f}% [{100 * np.quantile(v, .025):.0f}, {100 * np.quantile(v, .975):.0f}]"  # noqa: E731


def boot(g, stop):
    u, _ = G[g]; per = [(stop[u == x].sum(), (u == x).sum()) for x in np.unique(u)]; p = np.array(per); out = []
    for _ in range(N):
        s = p[rng.integers(0, len(p), len(p))]; out.append(s[:, 0].sum() / s[:, 1].sum())
    return f"{100 * stop.mean():.0f}% [{100 * np.quantile(out, .025):.0f}, {100 * np.quantile(out, .975):.0f}]"


def fixed(g, c):  # live rule: A 0.35, B 0.55, gates on; True = not allowed
    return np.array([fusion.decide(x[c], x[2], x[3], 0.35, 0.55, True) != "allow" for x in G[g][1]])


L = ["# E36: friction budget and cause routing (97 people, scores from E29)", "",
     "Produced by `e36_friction_budget.py`. Real people (StrokePIN), team-generated bots; the impostor uses another device (favours us).", "",
     "## 1. Live fixed rule (A 0.35, gates on): share NOT allowed silently", "", "| Group | known recipient | new recipient |", "|---|---|---|"]
for g in G: L.append(f"| {g} | {boot(g, fixed(g, 0))} | {boot(g, fixed(g, 1))} |")

splits = []
for _ in range(N):
    p = rng.permutation(USERS); splits.append((set(p[:len(p) // 2]), set(p[len(p) // 2:])))
masks = {g: [(np.isin(G[g][0], list(a)), np.isin(G[g][0], list(b))) for a, b in splits] for g in G}


def run(alpha, c, cal_c):
    """Threshold = conformal quantile of owner risk among calibration people in context cal_c, applied in context c to other people."""
    out = {g: [] for g in G}
    for i in range(N):
        cal = np.sort(G[OWN][1][masks[OWN][i][0], cal_c]); n = len(cal); k = int(np.ceil((n + 1) * (1 - alpha)))
        t = cal[k - 1] if k <= n else np.inf
        for g in G: out[g].append((G[g][1][masks[g][i][1], c] > t).mean())
    return out


L += ["", "## 2. Friction budget: threshold calibrated on other people, per context", "",
      "Mean [2.5, 97.5 percentile over 300 random splits by person]. Budget alpha = the share of genuine transfers the bank accepts to interrupt.", "",
      "| Budget | context | owner interrupted | PIN-knowing impostor stopped | bot T4 stopped | replay ±15% stopped | template-aware 1.0 stopped |", "|---|---|---|---|---|---|---|"]
for a in (0.05, 0.10, 0.15, 0.20):
    for n, c in CTX.items():
        r = run(a, c, c); gs = [OWN, IMP, ATT[4], ATT[6], ATT[9]]
        L.append(f"| {pc(a)} | {n} | " + " | ".join(ci(r[g]) for g in gs) + " |")
r = run(0.10, 1, 0)
L += ["", f"Without per-context calibration (threshold from known recipients used on new ones), a 10% budget interrupts {ci(r[OWN])} of owners at new recipients."]

L += ["", "### 2b. Trade-off curve (new recipient, mean over the same splits; plotted in the VNPT proposal)", "", "| Budget | owner interrupted | PIN-knowing impostor stopped |", "|---|---|---|"]
for a in (.01, .02, .03, .05, .07, .1, .125, .15, .175, .2, .25, .3, .35, .4, .45, .5):
    r = run(a, 1, 1); L.append(f"| {100 * a:g}% | {100 * np.mean(r[OWN]):.1f}% | {100 * np.mean(r[IMP]):.1f}% |")

L += ["", "## 3. Cause routing: suspected cause among sessions stopped by the live rule (known recipient)", "",
      "machine = human score < 0.5; other person = human >= 0.5 and owner < 0.5; unclear = stopped by the sum only.", "",
      "| Group | stopped | machine | other person | unclear |", "|---|---|---|---|---|"]
for g in G:
    x = G[g][1][fixed(g, 0)]; m = x[:, 2] < .5; o = ~m & (x[:, 3] < .5); n = len(x)
    L.append(f"| {g} | {n} | {pc(m.mean())} | {pc(o.mean())} | {pc((~m & ~o).mean())} |")

L += ["", "### 3b. Hold only on strong machine evidence", "",
      f"Share of ALL sessions put on hold as a machine. Old routing: stopped and human score < 0.5. New routing: human score < {fusion.HUMAN_HOLD} (the live hold level, not tuned here; a replay sets the score to 0.1); weaker suspicion goes to the face check.", "",
      "| Group | held, old routing | held, new routing | sent to the face check, new routing |", "|---|---|---|---|"]
for g in G:
    x = G[g][1]; st = fixed(g, 0); hard = x[:, 2] < fusion.HUMAN_HOLD
    L.append(f"| {g} | {boot(g, st & (x[:, 2] < .5))} | {boot(g, hard)} | {boot(g, st & ~hard)} |")

L += ["", "## 4. Impostor success if a stopped session must pass a face check (ASSUMED face errors, known recipient)", "",
      "success = silently allowed + stopped x false match; owner failed = stopped x false non-match. Independence assumed.", "",
      "| Face false match | Face false non-match | impostor success | owner wrongly failed |", "|---|---|---|---|"]
si, so = fixed(IMP, 0).mean(), fixed(OWN, 0).mean()
for fm, fn in ((0.001, 0.02), (0.01, 0.05), (0.05, 0.10)):
    L.append(f"| {100 * fm:.1f}% | {pc(fn)} | {100 * (1 - si + si * fm):.1f}% | {100 * so * fn:.1f}% |")
L += ["", "The face check cannot recover the sessions that are never stopped: the silent-allow rate dominates.", ""]
(ROOT / "research/results/e36_friction_budget.md").write_text("\n".join(L), encoding="utf-8"); print("\n".join(L))
