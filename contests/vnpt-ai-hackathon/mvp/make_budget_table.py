"""Rebuild teller/budget_table.json from the E29 score dump. Run: python make_budget_table.py DUMP.pkl (our own pickle, see E36)."""
import json, pickle, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from teller import budget  # noqa: E402

rows = next(iter(pickle.load(open(sys.argv[1], "rb")).values()))  # first group = genuine owners: (user, risk_known, risk_new, human, owner, fold)
t = {name: {str(p): round(budget.threshold([r[i] for r in rows], p / 100), 4) for p in range(1, 31)} for name, i in (("known", 1), ("new", 2))}
out = {"source": "StrokePIN owners (CC BY-NC-SA 4.0), scores from E29; TEMPORARY, replace with the bank's own calibration",
       "n_people": len({r[0] for r in rows}), "n_transfers": len(rows), "thresholds": t}
Path(budget.__file__).with_name("budget_table.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")
print(out["n_people"], out["n_transfers"], {k: (v["5"], v["15"]) for k, v in t.items()})
