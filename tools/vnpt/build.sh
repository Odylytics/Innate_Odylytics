#!/usr/bin/env bash
# Rebuild the VNPT proposal (vi + en): figures (Chromium via playwright), .docx (npm docx), LaTeX source and PDF (tectonic).
# Usage: tools/vnpt/build.sh   Needs: npm i -g docx playwright, brew install tectonic
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=vnpt-ai-hackathon/submission TEX=vnpt-ai-hackathon/latex
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
mkdir -p "$TEX/figures" "$TEX/fonts"
cp tools/fonts/Manrope-{Regular,Bold}.ttf "$TEX/fonts/"
cp tools/assets/lockup-ink.png "$TEX/figures/"
node tools/vnpt/figures.js "$TEX/figures"
node tools/vnpt/build_proposal.js "$TEX/figures" "$OUT" "$TEX"
for f in "$OUT"/*.docx; do zip -qd "$f" '*/' >/dev/null 2>&1 || true; done
PDF=$(mktemp -d)
for l in vi en; do
  tectonic --outdir "$PDF" "$TEX/proposal-$l.tex"
  mv "$PDF/proposal-$l.pdf" "$OUT/Innate-VNPT-Proposal-$(echo $l | tr a-z A-Z).pdf"
done
