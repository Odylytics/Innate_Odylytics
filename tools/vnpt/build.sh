#!/usr/bin/env bash
# Compile the VNPT proposal (vi + en) from contests/vnpt-ai-hackathon/latex/ to PDF.
# Needs tectonic (brew install tectonic); without it, xelatex from TeX Live gives the same layout.
# Figures change rarely; redraw them with: node tools/vnpt/figures.js contests/vnpt-ai-hackathon/latex/figures (needs npm playwright)
set -euo pipefail
cd "$(dirname "$0")/../.."
PDF=$(mktemp -d); OUT=contests/vnpt-ai-hackathon/submission/draft; mkdir -p "$OUT"  # git-ignored: what was handed in (submission/round-1/) stays as it was
build() {
  local l=$1
  if command -v tectonic >/dev/null; then
    tectonic --outdir "$PDF" "contests/vnpt-ai-hackathon/latex/proposal-$l.tex"
  else
    for _ in 1 2 3; do (cd contests/vnpt-ai-hackathon/latex && xelatex -interaction=nonstopmode -halt-on-error -output-directory="$PDF" "proposal-$l.tex" >"$PDF/$l.out") || { grep -A6 '^!' "$PDF/$l.out"; exit 1; }; done
    grep -E 'undefined|Overfull|Missing character' "$PDF/proposal-$l.log" || true
  fi
  mv "$PDF/proposal-$l.pdf" "$OUT/Innate-VNPT-Proposal-$(echo $l | tr a-z A-Z).pdf"
}
build vi & vi=$!; build en & en=$!; wait $vi; wait $en  # the two languages are independent
