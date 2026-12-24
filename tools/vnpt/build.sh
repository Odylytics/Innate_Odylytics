#!/usr/bin/env bash
# Compile the VNPT proposal (vi + en) from vnpt-ai-hackathon/latex/ to PDF.
# Needs tectonic (brew install tectonic); without it, xelatex from TeX Live gives the same layout.
# Figures change rarely; redraw them with: node tools/vnpt/figures.js vnpt-ai-hackathon/latex/figures (needs npm playwright)
set -euo pipefail
cd "$(dirname "$0")/../.."
PDF=$(mktemp -d)
build() {
  local l=$1
  if command -v tectonic >/dev/null; then
    tectonic --outdir "$PDF" "vnpt-ai-hackathon/latex/proposal-$l.tex"
  else
    for _ in 1 2 3; do (cd vnpt-ai-hackathon/latex && xelatex -interaction=nonstopmode -halt-on-error -output-directory="$PDF" "proposal-$l.tex" >"$PDF/$l.out") || { grep -A6 '^!' "$PDF/$l.out"; exit 1; }; done
    grep -E 'undefined|Overfull|Missing character' "$PDF/proposal-$l.log" || true
  fi
  mv "$PDF/proposal-$l.pdf" "vnpt-ai-hackathon/submission/Innate-VNPT-Proposal-$(echo $l | tr a-z A-Z).pdf"
}
build vi & vi=$!; build en & en=$!; wait $vi; wait $en  # the two languages are independent
