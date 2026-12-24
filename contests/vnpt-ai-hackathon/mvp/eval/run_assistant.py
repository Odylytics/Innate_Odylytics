"""Score the officer assistant: right source first, right source shown, and refusing questions the documents do not cover.
Run: python eval/run_assistant.py   (questions AND documents were written by the team: this is a check of the pipeline, not a field result)"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parents[1]))
from teller import assistant, vnpt  # noqa: E402


def run(name: str) -> dict:
    rows = [json.loads(x) for x in (Path(__file__).parent / f"questions_{name}.jsonl").read_text(encoding="utf-8").splitlines()]
    bad, ok, refuse = [], 0, 0
    for r in rows:
        a = assistant.ask(r["q"]); got = [s["id"] for s in a["sources"]]
        good = (r["source"] in got) if r["source"] else not a["found"]
        ok += good and r["source"] is not None; refuse += good and r["source"] is None
        if not good: bad.append((r["q"], r["source"], got))
    n = sum(r["source"] is not None for r in rows)
    return {"set": name, "mode": vnpt.modes()["smartbot"], "answerable": n, "right_source": ok, "unanswerable": len(rows) - n, "refused": refuse, "errors": bad}


if __name__ == "__main__":
    for s in ("dev", "test"):
        r = run(s); print({k: v for k, v in r.items() if k != "errors"}, *r["errors"], sep="\n  ")
