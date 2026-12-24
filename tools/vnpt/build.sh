#!/usr/bin/env bash
# Rebuild the VNPT proposal: figures (Chromium via playwright), vi + en .docx, PDF (LibreOffice). Usage: tools/vnpt/build.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=vnpt-ai-hackathon/submission
FIG=$(mktemp -d)
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
node tools/vnpt/figures.js "$FIG"
node tools/vnpt/build_proposal.js "$FIG" "$OUT"
for f in "$OUT"/*.docx; do zip -qd "$f" '*/' >/dev/null 2>&1 || true; done
soffice --headless --convert-to pdf --outdir "$OUT" "$OUT"/*.docx >/dev/null
