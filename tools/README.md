# Tools

Scripts that build documents and pictures. Nothing here runs in the product. Run everything from the repository root.

| Folder | Builds | Command |
|---|---|---|
| `vnpt/` | The proposal PDFs, Vietnamese and English | `bash tools/vnpt/build.sh` (needs `tectonic`, or `xelatex`) |
| | The figures of the proposal, as vector PDF | `node tools/vnpt/figures.js contests/vnpt-ai-hackathon/latex/figures [name ...]` (needs npm `playwright`) |
| `readme/` | The pictures of the root README | `node tools/readme/images.js` (after redrawing a figure it uses) |
| `momo/` | The **first-round** MoMo pack only: guide, deck, source zip | `bash tools/momo/build_submission.sh` (macOS with PowerPoint). Not the final deck, which is edited by hand |
| `brand/` | Fills brand marks into an HTML page (`build_brand.py`), QR codes (`qr.mjs`) | used by `momo/` |
| `assets/` | Logos, QR codes, icons and illustrations shared by the scripts above, and the Python that draws them | |
| `fonts/` | Sora and Manrope (SIL Open Font License) | install them before opening a deck |

`figures.js` prints "is wider than the page" when a figure does not fit: Chromium then shrinks the whole figure, so fix the width instead of ignoring it.
