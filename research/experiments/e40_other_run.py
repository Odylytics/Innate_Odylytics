"""E40: the E36 figure (73% of PIN-knowing strangers suspected at a 15% budget) on re-segmented StrokePIN, and with the owner in another typing run.

raw: the published pipeline, must reproduce 73%. clean5 / clean4: about 9% of the published entries are shifted by one tap (strokepin_clean.py); PINs with at least
5 / 4 clean entries. run4: four PIN pairs share four digits but were typed in different runs, so the owner can be tested outside the run of the template; models retrained on
the first four digits. Executes the source of e29 up to its score dump and overwrites none of its results. About 9 minutes per arm.
Run: uv run --no-project --with pandas --with numpy --with scikit-learn --with lightgbm --with pydantic python research/experiments/e40_other_run.py raw|clean5|clean4|run4"""
import json, sys, types
from collections import defaultdict
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent; EXP = HERE; sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
PAIRS = [("194012", "194011", 0), ("201412", "201499", 0), ("121940", "111940", 2), ("122914", "992914", 2)]


def clean_sessions():
    """the product loader's output format and per-person key centres, from re-segmented entries, first posture only"""
    import strokepin_clean as SP
    P, _, _ = SP.load(); out = []
    for u, blocks in P.items():
        pts = defaultdict(list)
        for (pin, _), es in blocks.items():
            for e in es:
                for ch, t in zip(pin, e["taps"]): pts[ch].append((t["x"], t["y"]))
        c = {k: tuple(np.median(np.array(v), 0)) for k, v in pts.items()}
        if len(c) < 10: continue
        gap = lambda pairs, ax: float(np.median([abs(c[a][ax] - c[b][ax]) for a, b in pairs]))  # noqa: E731,B023
        w, h = gap(("21", "32", "54", "65"), 0), gap(("41", "74", "52", "85"), 1)
        for (pin, post), es in blocks.items():
            if post != "sit": continue
            for i, e in enumerate(es):
                t0 = e["taps"][0]["t_down"]
                taps = [{"key": ch, "t_down": (t["t_down"] - t0) / 1e6, "t_up": (t["t_up"] - t0) / 1e6, "x": t["x"], "y": t["y"], "w": t["w"], "h": t["h"], "key_cx": c[ch][0], "key_cy": c[ch][1], "key_w": w, "key_h": h} for ch, t in zip(pin, e["taps"])]
                out.append({"user": u, "pin": pin, "sample": f"{u}-{pin}-{i}", "order": i, "session": {"user_id": u, "pin_taps": taps, "swipes": [], "screens": []}})
    return out


def cut(e, a, b, pin):
    t = [dict(x) for x in e["session"]["pin_taps"][a:b]]; z = t[0]["t_down"]
    for x in t: x["t_down"] -= z; x["t_up"] -= z
    return {**e, "pin": pin, "session": {**e["session"], "pin_taps": t}}


def budget(own, imp, alpha=.15, n=300):
    """E36: conformal quantile of owner risk among calibration people, applied to other people. rows: (user, risk)"""
    rng = np.random.default_rng(36); ou, ov = np.array([r[0] for r in own]), np.array([r[1] for r in own]); iu, iv = np.array([r[0] for r in imp]), np.array([r[1] for r in imp]); U = np.unique(ou); res = []
    for _ in range(n):
        p = rng.permutation(U); cal, te = p[:len(p) // 2], p[len(p) // 2:]; c = np.sort(ov[np.isin(ou, cal)]); k = int(np.ceil((len(c) + 1) * (1 - alpha))); t = c[k - 1]
        res.append(((ov[np.isin(ou, te)] > t).mean(), (iv[np.isin(iu, te)] > t).mean()))
    r = np.array(res); return {k: [round(100 * float(x), 1) for x in (r[:, i].mean(), *np.quantile(r[:, i], [.025, .975]))] for i, k in enumerate(("owner suspected", "stranger suspected"))}


def main(arm):
    if arm != "raw":
        S = clean_sessions(); pairs = []
        if arm == "run4":
            pairs = {(e["user"], e["pin"], e["order"]): e for e in S}; S = [cut(e, 0, 4, e["pin"]) for e in S]
        sys.modules["strokepin_loader"] = types.SimpleNamespace(load=lambda: S)
    src = (EXP / "e29_cv_end_to_end.py").read_text(); src = src[:src.index("import os, pickle\nif os.environ")]
    def sub(a, b):
        nonlocal src; assert src.count(a) == 1, (src.count(a), a); src = src.replace(a, b)
    if arm == "clean4": sub("len(ents) >= 5]", "len(ents) >= 4]")
    if arm == "run4":  # train as e29 does, then score only the pairs
        sub('"n_taps": 6', '"n_taps": 4'); sub("rng.choice(PINS), pool", "rng.choice(PINS)[:4], pool"); i, j = src.index("    for u in sorted(test):\n        pins ="), len(src); src = src[:i] + "    PAIR_TEST(sorted(test), globals())\n"
    out = {"same run": [], "other run": [], "stranger same": [], "stranger other": []}
    def pair_test(test, g):
        for u in test:
            for a, b, s in PAIRS:
                ea = [pairs[u, a, i] for i in range(6) if (u, a, i) in pairs]; eb = [pairs[u, b, i] for i in range(6) if (u, b, i) in pairs]
                if len(ea) < 4 or not eb: continue
                ft = lambda e: g["features"].extract(cut(e, s, s + 4, a)["session"])  # noqa: E731,B023
                ses = lambda e: cut(e, s, s + 4, a)["session"]  # noqa: E731,B023
                fs = [ft(e) for e in ea]; tpl = g["owner"].build_template(fs[:3]); hist = fs[:3]; risk = lambda e: g["decide"](ses(e), ft(e), tpl, hist, False)[0]  # noqa: E731,B023
                out["same run"] += [(u, risk(e)) for e in ea[3:]]; out["other run"] += [(u, risk(e)) for e in eb]
                for key, pin in (("stranger same", a), ("stranger other", b)):
                    pool = [e for (v, p, _), e in pairs.items() if p == pin and v != u]; out[key] += [(u, risk(e)) for e in g["rng"].sample(pool, min(8, len(pool)))]
    g = {"__name__": "e29", "__file__": str(EXP / "e29_cv_end_to_end.py"), "PAIR_TEST": pair_test}; exec(compile(src, "e29", "exec"), g)
    if arm == "run4":
        assert out["same run"], "no pairs"; res = {"people": len({u for u, _ in out["same run"]}), "n": {k: len(v) for k, v in out.items()}}
        for a in (.15, .25): res[f"budget {a}"] = {"owner in the same run": budget(out["same run"], out["stranger same"], a), "owner in the other run": budget(out["other run"], out["stranger other"], a)}
        t = np.quantile([r for _, r in out["same run"]], .85); res["threshold for 15% in the same run"] = {k: round(100 * float(np.mean([r > t for _, r in v])), 1) for k, v in out.items()}
    else:
        R, G = g["R"], g["GROUPS"]; res = {"people": len({r[0] for r in R[G[0]]}), "owner entries": len(R[G[0]]), "stranger entries": len(R[G[1]])} | {f"budget {a}": budget([r[:2] for r in R[G[0]]], [r[:2] for r in R[G[1]]], a) for a in (.05, .10, .15, .20, .25)}
    print(arm, json.dumps(res))


if __name__ == "__main__": main(sys.argv[1])
