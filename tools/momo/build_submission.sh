#!/usr/bin/env bash
# Rebuilds the FIRST-ROUND hand-in (03/12/2026): contests/momo-tech-contest/submission/round-1/{Product,Slide,Document}. The final deck is NOT built here. Usage: TEAM="Team name" MEMBERS="A, B, C" WEB_URL="https://..." tools/momo/build_submission.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
TEAM="${TEAM:-Odylytics}"; MEMBERS="${MEMBERS:-}"; WEB_URL="${WEB_URL:-https://innate.odylytics.com}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT=contests/momo-tech-contest/submission/round-1; T=$(mktemp -d)
rm -rf $OUT/Product $OUT/Slide $OUT/Document; mkdir -p $OUT/Product $OUT/Slide $OUT/Document   # keep $OUT itself so an open editor does not spawn "Product 2"
fill() { sed -e "s|@TEAM@|$TEAM|g" -e "s|@WEB_URL@|$WEB_URL|g" "$1"; }
pdf() { "$CHROME" --headless=new --disable-gpu --no-pdf-header-footer --virtual-time-budget=15000 --print-to-pdf="$2" "file://$1" >/dev/null 2>&1; }

# 1) Product: 1-page A4 guide
fill tools/momo/product-guide.html > $T/g0.html && python3 tools/brand/build_brand.py $T/g0.html $T/guide.html "$PWD/tools/assets" && pdf $T/guide.html "$PWD/$OUT/Product/Innate-product-guide.pdf"
# 2) Slide: editable PPTX (tools/momo/build_pptx.js) -> PDF exported by PowerPoint itself (macOS), so the PDF is exactly what the PPTX shows
[ -d tools/momo/node_modules/pptxgenjs ] || npm --prefix tools/momo i pptxgenjs --silent
node tools/momo/build_pptx.js "$PWD/$OUT/Slide/Innate-slides.pptx" "$TEAM" "$WEB_URL"
osascript tools/momo/lib/export_pdf.applescript "$PWD/$OUT/Slide/Innate-slides.pptx" "$PWD/$OUT/Slide/Innate-slides.pdf"
mkdir -p $OUT/Slide/fonts && cp tools/fonts/*.ttf $OUT/Slide/fonts/   # Sora + Manrope (SIL OFL): install before editing the PPTX
# 3) Document: source .zip (committed files only, excluding papers/, .env, db) + README
S=$T/src/Innate_Odylytics; mkdir -p $S
git ls-files -co --exclude-standard -z | grep -z -v -E '^(papers/|research/deep-model/|contests/|docs/brand/Brand-identity-kit.pdf|\.claude/)|\.env' | xargs -0 -I{} cp --parents "{}" $S 2>/dev/null || \
  git ls-files -co --exclude-standard | grep -v -E '^(papers/|research/deep-model/|contests/|docs/brand/Brand-identity-kit.pdf|\.claude/)|\.env' | rsync -a --files-from=- . $S
cp $OUT/Document/README.md $S/README.md   # TEAM and MEMBERS are no longer substituted: the README names the team directly
(cd $T/src && zip -qr "$OLDPWD/$OUT/Document/Innate-source-code.zip" Innate_Odylytics -x '*/__pycache__/*' '*.pyc' '*/node_modules/*')
rm -rf $T
for f in $OUT/*/*; do echo "$f  $(du -h "$f" | cut -f1)"; done
for p in $OUT/Product/*.pdf $OUT/Slide/*.pdf; do echo "$p: $(python3 -c "import re,sys;print(len(re.findall(rb'/Type\s*/Page[^s]',open(sys.argv[1],'rb').read())))" "$p") pages"; done
