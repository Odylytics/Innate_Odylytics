"""Checks that every relative link in a document resolves, and that every repository path named in a document or a code comment exists.

Usage, from anywhere: python3 tools/check_links.py      (exit code 1 if something is broken; standard library only)
Not checked: web addresses, files handed in as they are (SKIP), git-ignored places (LOCAL), paths with placeholders such as {a,b} or <x>.
"""
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOP = ("backend", "web", "sdk", "attacker", "research", "docs", "contests", "tools")
SKIP = ("contests/momo-tech-contest/submission/",)  # hand-in texts, kept word for word
LOCAL = ("papers/", "research/data", "research/external", "backend/.env", "web/dist", "contests/momo-tech-contest/submission/round-1/Slide",
         "contests/momo-tech-contest/submission/round-1/Document/Innate-source-code.zip", "research/results/team_analysis.md", "contests/vnpt-ai-hackathon/mvp/.env")

files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.splitlines()
docs = [f for f in files if f.endswith((".md", ".html")) and not f.startswith(SKIP) and (ROOT / f).exists()]


def anchors(path):
    """GitHub heading ids: lower case, punctuation dropped, spaces to hyphens, -1, -2... for repeats."""
    seen, out = {}, set()
    text = re.sub(r"^```.*?^```", "", path.read_text(encoding="utf8"), flags=re.S | re.M)
    for h in re.findall(r"^#{1,6}\s+(.*?)\s*#*$", text, flags=re.M):
        h = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", h).replace("`", "").replace("*", "").lower()
        h = "".join(c for c in h if c in " -_" or unicodedata.category(c)[0] in "LNM").replace(" ", "-")
        out.add(h + (f"-{seen[h]}" if h in seen else ""))
        seen[h] = seen.get(h, 0) + 1
    return out


bad = []
for f in docs:
    p = ROOT / f
    text = p.read_text(encoding="utf8")
    body = re.sub(r"^```.*?^```", "", text, flags=re.S | re.M)
    links = re.findall(r"\]\(([^)\s]+)\)", body) + re.findall(r"(?:href|src)=\"([^\"]+)\"", body)
    for t in links:
        if re.match(r"[a-z][a-z0-9+.-]*:|/|\$|@", t):  # web address, absolute path, template placeholder
            continue
        path, _, frag = t.replace("%20", " ").partition("#")
        dest = (p.parent / path).resolve() if path else p
        rel = str(dest.relative_to(ROOT)) if dest.is_relative_to(ROOT) else str(dest)
        if not dest.exists():
            if not rel.startswith(tuple(x.rstrip("/") for x in LOCAL)):
                bad.append(f"{f}: link {t}")
        elif frag and dest.suffix == ".md" and frag not in anchors(dest):
            bad.append(f"{f}: no heading #{frag} in {rel}")
    if f.startswith(("docs/archive/", "research/deep-model/docs/draft-")):
        continue  # archived texts and drafts may name files that are gone or were never written
    for t in re.findall(r"`([A-Za-z0-9_.-]+/[^`\s]*)`", text):
        t = t.split(":")[0].rstrip(".,")
        if t.split("/")[0] not in TOP or re.search(r"[{}<>*$|]|\.\.\.", t) or t.startswith(LOCAL):
            continue
        if not (ROOT / t).exists() and not (p.parent / t).exists():
            bad.append(f"{f}: path `{t}`")

code = [f for f in files if f.endswith((".py", ".ts", ".tsx", ".js", ".mjs", ".sh", ".css", ".tex", ".sty", ".swift", ".toml")) and (ROOT / f).exists()]
for f in code:
    for t in re.findall(r"(?<![\w./@-])((?:" + "|".join(TOP) + r")/[\w./-]+\.(?:md|html|pdf|py|js|ts|tsx|sh|json|svg|png))\b", (ROOT / f).read_text(encoding="utf8")):
        if not (ROOT / t).exists() and not t.startswith(LOCAL):
            bad.append(f"{f}: path {t}")

bad = sorted(set(bad))
print(f"{len(docs)} documents and {len(code)} code files checked, {len(bad)} problems")
print("\n".join(bad))
sys.exit(bool(bad))
