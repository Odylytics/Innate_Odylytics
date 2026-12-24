# MoMo Tech Contest 2026

> Closed: first round handed in on 03/12/2026, top 5 on 08/12, final on 11/12. Kept as the record of what was submitted. Team: Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran.

| Folder | Content |
|---|---|
| [`submission/final/`](submission/final/) | Final round: two versions of the deck, the product guide, talk notes (Vietnamese) |
| [`submission/round-1/`](submission/round-1/) | First round: one-page product guide and the README handed in with the source code |
| [`notes/`](notes/) | Original plan of 23/11, proposal text, pitch script, video script, notes for the slides |
| [`rules/`](rules/) | Rules (summary and the original PDF), checklist, registration and questions |
| [`assets/`](assets/) | Event logos and screenshots used in the slides |

## Which deck
| File | Committed | Note |
|---|---|---|
| `Innate-slides-final-v2.{pptx,pdf}` | 09/12/2026, 22:51 | The later one: revised transfer flow, new logo in the footer |
| `Innate-slides-final.{pptx,pdf}` | 09/12/2026, 10:44 | The one the talk notes were written for |

The repository does not say which of the two was shown on stage; the team should confirm it and delete this sentence.

Both are edited by hand in PowerPoint. **Never rebuild them** with `tools/momo/build_pptx.js`: that script made the first-round deck and would overwrite the edits. To export a PDF, install Sora and Manrope (`tools/fonts/`), then run `tools/momo/lib/export_pdf.applescript` and `tools/momo/lib/pdf_links.swift` on a Mac.

## Figures in these files
They are the ones true at the time: threshold A 0.25 without the gates (owner allowed 77%, a stranger with the PIN 17%), "97 people", "114 tests". The rule the API runs today gives 89% and 27%. For anything new, take the figures from [`../../docs/product/flow.md`](../../docs/product/flow.md).
