# Working rules for the MoMo entry

The contest is over: change these files only on request. Read [`README.md`](README.md) for what each file is.

- The final decks in `submission/final/` are hand-edited in PowerPoint and are the master. **Never run `tools/momo/build_pptx.js` over them.** Export the PDF only on a Mac with Sora and Manrope installed (`tools/fonts/`), otherwise PowerPoint silently falls back to Calibri, then restore the picture links on page 10 with `tools/momo/lib/pdf_links.swift`.
- Team as entered: Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran (three members). Do not add Son T. Nguyen here.
- Slides say Allow / Ask again / Hold; `step_up` is only the API name. "Sources:" lines name real citations only (author, venue, year), no DOIs and no internal codes such as E29.
- The deck cites Aalto (Palin et al., MobileHCI 2019) wherever typing figures appear.
- Charts are native and editable, every figure traces to `research/`, legend colours keep one meaning (green allow, amber ask again, coral hold).
- Outcomes on the hidden stage page `#/finale` were scripted. Never present them as measured results.
