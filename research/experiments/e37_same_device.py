"""E37: is the owner signal the PERSON or the PHONE, and can a commercially licensed corpus replace StrokePIN for the owner model?

A. KDUA-Mobile (CC BY 4.0, 14 phones shared by 2+ people): impostor on ANOTHER phone vs impostor on the SAME phone, 5-fold CV by person.
   StrokePIN has one phone per person, so it cannot separate the two.
B. Owner model trained ONLY on KDUA-Mobile, tested on all 97 StrokePIN people (real PINs, never seen), against the untrained distance score and
   against a model trained on other StrokePIN people (5-fold CV by person). The population prior comes from the same corpus as the model.
Template k=2 in A (three sessions per record exist), k=3 in B. Bootstrap by person; for same-phone impostors by phone.
Run (from backend/): uv run --with pandas --with numpy --with lightgbm python ../research/experiments/e37_same_device.py
"""
import random, sys
from collections import defaultdict
from pathlib import Path

import lightgbm as lgb
import numpy as np

ROOT = Path(__file__).parents[2]
sys.path[:0] = [str(ROOT / "backend"), str(Path(__file__).parent)]
from app.scoring import features, owner  # noqa: E402
import kdua_loader, strokepin_loader  # noqa: E402

SEED, BOOT = 37, 500
CONTACT = {"tap_w_mean", "tap_h_mean"}
rng = random.Random(SEED)


def prep(S, who, grp):
    for e in S:
        e["f"] = features.extract(e["session"]); e["who"], e["grp"] = e[who], e[grp]
    return S


K = prep(kdua_loader.load(), "record", "seg")
P = prep(strokepin_loader.load(), "user", "pin")
for e in P: e["person"] = e["device"] = e["user"]
TK = sorted(k for k in P[0]["f"] if k.startswith(("pin_hold_", "pin_flight_")) or k == "pin_total")


def prior(S, people):
    g = defaultdict(list)
    for e in S:
        if e["person"] in people: g[(e["who"], e["grp"])].append([e["f"][k] for k in TK])
    # median across groups: long thinking pauses in the sentence corpus would dominate a mean
    owner._PRIOR = {"within_var": dict(zip(TK, np.median([np.var(v, axis=0, ddof=1) for v in g.values() if len(v) >= 2], axis=0).tolist())), "n_taps": 6, "nu": 5}


def rows(S, people, k, draws, n_imp, same_first=False):
    """(|z| matrix, kind 0 owner / 1 impostor other phone / 2 impostor same phone, victim person, victim phone, keys)."""
    by, bg = defaultdict(list), defaultdict(list)
    for e in S:
        if e["person"] in people: by[(e["who"], e["grp"])].append(e); bg[e["grp"]].append(e)
    X, kind, who, dev, keys = [], [], [], [], None
    for (w, g), es in by.items():
        if len(es) < k + 1: continue
        for _ in range(draws):
            enr = rng.sample(es, k); tpl = owner.build_template([e["f"] for e in enr]); keys = keys or sorted(tpl["mu"])
            others = [e for e in bg[g] if e["person"] != enr[0]["person"]]
            same = [e for e in others if e["device"] == enr[0]["device"]]; diff = [e for e in others if e["device"] != enr[0]["device"]]
            for lab, ents in ((0, [e for e in es if e not in enr]), (2, same), (1, rng.sample(diff, min(n_imp, len(diff))))):
                for e in ents:
                    z = owner.score(e["f"], tpl)[1]
                    X.append([abs(z[q]) for q in keys]); kind.append(lab); who.append(enr[0]["person"]); dev.append(enr[0]["device"])
    return np.array(X), np.array(kind), np.array(who), np.array(dev), keys


def fit(X, y):
    return lgb.LGBMClassifier(n_estimators=200, learning_rate=0.05, num_leaves=7, min_child_samples=30, subsample=0.8, subsample_freq=1,
                              colsample_bytree=0.8, random_state=SEED, verbose=-1, n_jobs=2).fit(X, y)


def met(gen, imp):
    ths = np.quantile(np.r_[gen, imp], np.linspace(0, 1, 400)); frr = 1 - np.searchsorted(np.sort(gen), ths, "right") / len(gen); far = np.searchsorted(np.sort(imp), ths, "right") / len(imp)
    i = np.argmin(abs(frr - far)); q = lambda f: float((imp <= np.quantile(gen, 1 - f)).mean())  # noqa: E731
    return np.array([(frr[i] + far[i]) / 2, q(.05), q(.15)])


def ci(s, kind, who, lab, cluster):
    """EER, FAR@FRR5%, FAR@FRR15% with a cluster bootstrap (cluster = person or phone of the victim)."""
    m = (kind == 0) | (kind == lab); s, kind, c = s[m], kind[m], cluster[m]
    if lab == 2: ok = np.isin(c, np.unique(c[kind == 2])); s, kind, c = s[ok], kind[ok], c[ok]  # owners of the shared phones only
    est = met(s[kind == 0], s[kind == lab]); u = np.unique(c); g = {x: (s[(c == x) & (kind == 0)], s[(c == x) & (kind == lab)]) for x in u}
    r = np.random.default_rng(0); b = []
    for _ in range(BOOT):
        p = r.choice(u, len(u)); b.append(met(np.concatenate([g[x][0] for x in p]), np.concatenate([g[x][1] for x in p])))
    lo, hi = np.quantile(b, [.025, .975], axis=0)
    return " | ".join(f"{e:.3f} [{a:.3f}, {z:.3f}]" for e, a, z in zip(est, lo, hi))


def folds(S, n=5):
    """People who share a phone (directly or through a chain) stay in one fold, so no same-phone pair is lost and no phone is on both sides."""
    comp = {e["person"]: e["person"] for e in S}
    for d in sorted({e["device"] for e in S}):
        ids = {comp[e["person"]] for e in S if e["device"] == d}; m = min(ids); comp = {p: m if c in ids else c for p, c in comp.items()}
    g = defaultdict(set)
    for p, c in comp.items(): g[c].add(p)
    out = [set() for _ in range(n)]; order = sorted(g); random.Random(SEED).shuffle(order)
    for c in sorted(order, key=lambda c: -len(g[c])): min(out, key=len).update(g[c])  # largest groups first into the smallest fold
    return out


L = ["# E37: same-phone impostors and a commercially licensed owner model", "",
     "Produced by `e37_same_device.py`. Real people only. KDUA-Mobile: CC BY 4.0, letters of one sentence as PIN-like 6-key entries (`kdua_loader.py`), "
     f"{len(K)} entries, {len({e['person'] for e in K})} people, {len({e['device'] for e in K})} phones. StrokePIN: {len(P)} entries, {len({e['person'] for e in P})} people, one phone each.",
     "FAR@FRR x% = share of impostors accepted when x% of owner entries are rejected (lower is better). Brackets: 95% bootstrap by person (by phone for same-phone rows).", ""]

# A
allp = {e["person"] for e in K}; res = defaultdict(list); meta = []
for te in folds(K):
    tr = allp - te; prior(K, tr); Xt, kt, _, _, keys = rows(K, tr, 2, 3, 12); Xe, ke, we, de, _ = rows(K, te, 2, 3, 12)
    no = [i for i, q in enumerate(keys) if q not in CONTACT]; tim = [i for i, q in enumerate(keys) if not q.startswith(("pin_dx", "pin_dy", "tap_"))]
    res["distance, no contact size (untrained)"].append(Xe[:, no].mean(1))
    for name, c in (("LightGBM, timing only", tim), ("LightGBM, timing + touch offset (the product's features)", no), ("LightGBM, + contact size", list(range(len(keys))))):
        res[name].append(fit(Xt[:, c], (kt > 0).astype(int)).predict_proba(Xe[:, c])[:, 1])
    meta.append((ke, we, de))
ke, we, de = (np.concatenate(x) for x in zip(*meta))
L += ["## A. Person or phone? (KDUA-Mobile, k=2, 5-fold CV by groups of people sharing phones)", "",
      f"Test rows: {(ke == 0).sum()} owner, {(ke == 1).sum()} impostor on another phone, {(ke == 2).sum()} impostor on the same phone ({len(np.unique(de[ke == 2]))} shared phones; people who share a phone are always in the same fold).", "",
      "| Score | Impostor uses | EER | FAR@FRR5% | FAR@FRR15% |", "|---|---|---|---|---|"]
for name, v in res.items():
    s = np.concatenate(v)
    L += [f"| {name} | another phone | {ci(s, ke, we, 1, we)} |", f"| {name} | the SAME phone | {ci(s, ke, we, 2, de)} |"]

# B
pp = {e["person"] for e in P}; no_ = lambda ks: [i for i, q in enumerate(ks) if q not in CONTACT]  # noqa: E731
prior(K, allp); Xk, kk, _, _, keys = rows(K, allp, 2, 3, 12); mk = fit(Xk[:, no_(keys)], (kk > 0).astype(int))
state = rng.getstate(); Xk_te, k1, w1, _, _ = rows(P, pp, 3, 1, 6)
res = {"KDUA-Mobile only (CC BY 4.0), StrokePIN never seen": mk.predict_proba(Xk_te[:, no_(keys)])[:, 1]}
own_s, own_k, own_w, base = [], [], [], []
for te in folds(P):
    tr = pp - te; prior(P, tr); Xt, kt, _, _, ks = rows(P, tr, 3, 2, 12); Xe, k2, w2, _, _ = rows(P, te, 3, 1, 6); c = no_(ks)
    own_s.append(fit(Xt[:, c], (kt > 0).astype(int)).predict_proba(Xe[:, c])[:, 1]); base.append(Xe[:, c].mean(1)); own_k.append(k2); own_w.append(w2)
k2, w2 = np.concatenate(own_k), np.concatenate(own_w)
L += ["", "## B. Owner model tested on StrokePIN PINs (k=3, impostor knows the PIN, another phone)", "",
      "| Trained on | EER | FAR@FRR5% | FAR@FRR15% |", "|---|---|---|---|",
      f"| nothing (distance, StrokePIN prior) | {ci(np.concatenate(base), k2, w2, 1, w2)} |",
      f"| KDUA-Mobile only (CC BY 4.0), StrokePIN never seen | {ci(res['KDUA-Mobile only (CC BY 4.0), StrokePIN never seen'], k1, w1, 1, w1)} |",
      f"| other StrokePIN people (CC BY-NC-SA 4.0), 5-fold CV | {ci(np.concatenate(own_s), k2, w2, 1, w2)} |"]
(ROOT / "research/results/e37_same_device.md").write_text("\n".join(L) + "\n", encoding="utf-8"); print("\n".join(L))
