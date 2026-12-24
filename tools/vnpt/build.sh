#!/usr/bin/env bash
# Compile the VNPT proposal (vi + en) from vnpt-ai-hackathon/latex/ to PDF. Needs: brew install tectonic
# Figures change rarely; redraw them with: node tools/vnpt/figures.js vnpt-ai-hackathon/latex/figures (needs npm playwright)
set -euo pipefail
cd "$(dirname "$0")/../.."
PDF=$(mktemp -d)
for l in vi en; do
  tectonic --outdir "$PDF" "vnpt-ai-hackathon/latex/proposal-$l.tex"
  mv "$PDF/proposal-$l.pdf" "vnpt-ai-hackathon/submission/Innate-VNPT-Proposal-$(echo $l | tr a-z A-Z).pdf"
done
