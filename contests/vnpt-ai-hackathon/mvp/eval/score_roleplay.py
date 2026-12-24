"""Score the role-play test (../field-kit.md): does the dialogue stop more coached transfers than a static warning, and how often does it bother genuine ones?

CSV columns: participant, arm (dialogue|warning), role (coached|genuine), sent (1 = the money left without staff, 0 = stopped).
  python eval/score_roleplay.py results.csv          python eval/score_roleplay.py --plan 30 > plan.csv   (balanced random plan)
Bootstrap by participant, because one person plays several rounds."""
import csv, random, sys


def plan(n: int, seed: int = 2026) -> list[tuple]:
    """Every participant plays all 4 cells once, in random order."""
    r = random.Random(seed); out = []
    for p in range(1, n + 1):
        cells = [(a, b) for a in ("dialogue", "warning") for b in ("coached", "genuine")]; r.shuffle(cells)
        out += [(f"P{p:02d}", a, b, "") for a, b in cells]
    return out


def rates(rows: list[dict]) -> dict:
    s = lambda a, b: [1 - int(r["sent"]) for r in rows if r["arm"] == a and r["role"] == b]  # noqa: E731
    m = lambda x: sum(x) / len(x) if x else float("nan")  # noqa: E731
    d, w = m(s("dialogue", "coached")), m(s("warning", "coached"))
    return {"coached stopped, dialogue": d, "coached stopped, warning": w, "difference": d - w, "genuine stopped, dialogue": m(s("dialogue", "genuine"))}


def summary(rows: list[dict], boot: int = 2000) -> dict:
    by = {}
    for r in rows:
        if r["arm"] not in ("dialogue", "warning") or r["role"] not in ("coached", "genuine") or r["sent"] not in ("0", "1"): raise ValueError(f"bad row: {r}")
        by.setdefault(r["participant"], []).append(r)
    g, ids, est = random.Random(0), list(by), rates(rows)
    bs = [rates([x for p in g.choices(ids, k=len(ids)) for x in by[p]]) for _ in range(boot)]
    q = lambda k: sorted(v for v in (b[k] for b in bs) if v == v)  # noqa: E731
    return {k: (v, *(lambda s: (s[int(.025 * len(s))], s[int(.975 * len(s))]) if s else (v, v))(q(k))) for k, v in est.items()} | {"participants": len(ids)}


if __name__ == "__main__":
    if sys.argv[1] == "--plan":
        print("participant,arm,role,sent"); [print(",".join(x)) for x in plan(int(sys.argv[2]))]
    else:
        for k, v in summary(list(csv.DictReader(open(sys.argv[1], encoding="utf-8")))).items():
            print(f"{k}: " + (f"{100 * v[0]:.0f}% [{100 * v[1]:.0f}, {100 * v[2]:.0f}]" if isinstance(v, tuple) else str(v)))
