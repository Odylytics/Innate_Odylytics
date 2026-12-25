"""StrokePIN entries re-segmented on the touch clock. About 9% of the published Sample IDs lack their first tap (it sits at the end of the previous
Sample ID), so 'six taps' does not mean 'these six digits'. person(f) returns {(pin, posture): [ {"taps": [...]}, ... ]} in time order."""
from pathlib import Path

import numpy as np
import pandas as pd

DATA = Path(__file__).parents[1] / "data/StrokePIN"
FILES = [f for f in sorted(DATA.glob("user*_touch.csv")) if f.stem != "user77_touch"]  # user77 is a copy of user67
CX, CY = {}, {}


def taps(f):
    """posture -> time-ordered unique taps, each with the PIN labels it was filed under"""
    d = pd.read_csv(f, dtype={"PIN": str}); d["act"] = d.ACTION_TYPE.str.extract(r"^(Down|Up|Move)")[0]; out = {}
    for post, p in d[d.act != "Move"].groupby("Posture"):
        T = {}
        for (_, pin), e in p.sort_values("Time", kind="stable").groupby(["Sample ID", "PIN"], sort=False):
            cur = None
            for r in e.itertuples():
                if r.act == "Down": cur = r
                elif cur is not None:
                    t = T.setdefault(cur.Time, {"t_down": cur.Time, "t_up": r.Time, "x": cur.X, "y": cur.Y, "w": cur.SizeMajor, "h": cur.SizeMinor, "pins": set()}); t["pins"].add(pin); cur = None
        out[post] = [T[k] for k in sorted(T)]
    return out


def centres(all_taps):
    """keypad centres from PINs made of one digit or read by position in correctly filed entries: robust medians over everybody"""
    P = {}
    for post in all_taps:
        for ts in post.values():
            for pin in {q for t in ts for q in t["pins"]}:
                run = [t for t in ts if pin in t["pins"]]
                for i in range(0, len(run) - 5, 6):
                    for ch, t in zip(pin, run[i:i + 6]): P.setdefault(ch, []).append((t["x"], t["y"]))
    return {k: np.median(v, 0) for k, v in P.items()}


def entries(post, C):
    keys = sorted(C); M = np.array([C[k] for k in keys]); out = {}
    for name, ts in post.items():
        dig = "".join(keys[int(np.argmin(((M - (t["x"], t["y"])) ** 2).sum(1)))] for t in ts); i = 0
        while i <= len(ts) - 6:
            w = dig[i:i + 6]; near = set.union(*(t["pins"] for t in ts[i:i + 6])); gap = max(b["t_down"] - a["t_up"] for a, b in zip(ts[i:], ts[i + 1:i + 6]))
            if w in near and gap < 3e9: out.setdefault((w, name), []).append({"taps": ts[i:i + 6]}); i += 6
            else: i += 1
    return out


def load(workers=3):
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(workers) as ex: raw = list(ex.map(taps, FILES))
    C = centres(raw); P = {f.stem.split("_")[0]: entries(r, C) for f, r in zip(FILES, raw)}; n = sum(len(e) for p in P.values() for e in p.values())
    assert len(C) == 10 and max(len(e) for p in P.values() for k, e in p.items()) <= 30, "decoder or segmentation is broken"
    return P, C, n


if __name__ == "__main__":
    P, C, n = load(); print(len(P), "people,", n, "clean entries; centres", {k: v.round().tolist() for k, v in sorted(C.items())})
    print("entries per block:", dict(pd.Series([len(e) for p in P.values() for e in p.values()]).value_counts()))
    # how many published entries are shifted: six taps, digits 1-5 decode to PIN digits 2-6, and the first tap does not fit
    import collections
    keys = sorted(C); M = np.array([C[k] for k in keys]); c = collections.Counter()
    for f in FILES:
        d = pd.read_csv(f, dtype={"PIN": str}); d = d[d.ACTION_TYPE.str.startswith("Down")].sort_values("Time", kind="stable")
        for (_, pin, _), e in d.groupby(["Sample ID", "PIN", "Posture"], sort=False):
            w = "".join(keys[int(np.argmin(((M - p) ** 2).sum(1)))] for p in e[["X", "Y"]].to_numpy(float)); c["right" if w == pin else "shifted" if len(w) == 6 and w[:5] == pin[1:] else "other"] += 1
    print("published entries:", dict(c), "shifted share", round(c["shifted"] / sum(c.values()), 4))
