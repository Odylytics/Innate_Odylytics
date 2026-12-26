# Working rules for the VNPT entry

Read [`README.md`](README.md) for dates and files. Everything here was decided by the user on 24/12/2026 unless a date says otherwise. **The proposal was handed in on 26/12/2026: the files in `submission/round-1/` are frozen, do not change or rebuild them.**

## Building the proposal
- LaTeX only, no Word. Edit `latex/proposal-vi.tex` and `latex/proposal-en.tex` together; same content, same number of pages, **at most 15 each** (now 15: 14 of text, references alone on the last).
- `bash tools/vnpt/build.sh` writes `submission/draft/Innate-VNPT-Proposal-{VI,EN}.pdf` (git-ignored). Figures: `node tools/vnpt/figures.js contests/vnpt-ai-hackathon/latex/figures name ...` (name only what changed). After redrawing the door, vault, architecture or roadmap figure, run `node tools/readme/images.js` too.
- The last page is full with 35 references: a new one needs an old one to go.

## Content that must stay true
- **Yardstick (26/12):** the PDF handed in, `submission/round-1/Odylytics_Innate_De01-BFSI_Vong1_Proposal_EN-VI.pdf`. Everything made for round 2 must agree with it.
- **Flow:** [`docs/product/flow.md`](../../docs/product/flow.md) spells out the flow of the PDF (Figures 4 and 5) for `mvp/`, `ios-app/` and the web demo. Change it first, then the others.
- **Figures:** 73% = strangers *suspected* at the PIN step, never "blocked". Never multiply it with the 34% of the copied sentence: the two steps were not measured together. It is a same-run figure: on four digits 70% falls to 46% when the owner types in another run (E40). The self-chosen question has no figure at all: never give it one. The old 84% and old Table 4 are dropped. StrokePIN has 96 people.
- **Table 4** (one million accounts: 0.9 extra questions per customer a year, 900,000 SmartBot calls at the door before any copied sentence, 64 cases) is arithmetic on stated assumptions; the 64 cases are the fee saved for *customers*, not "the bank breaks even".
- **Market figure:** nested TAM, SAM and SOM circles, not to scale; the price of 2,000 VND per account is an assumption.
- **Opening case** (HCMC, June 2025, 31.73 million VND): no names, no password, no claim that Innate would have stopped it, no word on how the two people knew each other. The judgment number is left out because two sources disagree.
- **VNPT:** claims about VNPT Money come only from the verified table in [`notes/api-research.md`](notes/api-research.md). There is no agreement with VNPT, no native SDK, and nothing was ever called. The pilot SDK sends offsets, never the PIN (the web version still sends key labels, for test PINs). The merchant payment gateway is out of scope. Write "PIN" / "mã PIN" for the password.
- Limits are stated once, in section 5.2. Contact size is a device cue (E37), never an owner claim.
- Do not mention MoMo or any contest prize in the proposal.

## Layout
- **Cover:** the title is the slogan ("Your behaviour is your signature" / "Cách bạn chạm là chữ ký của bạn"), one mint line, one contest line, no more text. Panel exactly as wide as the text, rounded corners. Logos together in one row. QR in the top right corner; `\cover` in `innate.sty` lays a link over it, so change both together.
- **Foot:** Innate and Odylytics logos in grey (Innate 20 px beside 31 px, 36.4 mm wide in print: 44 mm was too large), page number bold at 14 pt, total at 8 pt. Last page adds "© 2026 Odylytics" on the left. No thank-you, no "all rights reserved": the repository is MIT.
- Captions sit below figures and tables. Figures and tables stand next to the text about them (`[!htb]`), never two figures stacked without text between. Body text 10.5 pt, prose with few bullets.
- Colours carry one meaning: green pass or gain, amber ask again, red hold or loss, blue VNPT service (`\keynumber{no|ok}{figure}{text}`).
- Comparison table (`t:compare`): Innate first and green, competitors grey, icons keep their colour. Table 5 compares BioCatch, Feedzai, ThreatFabric, TPBank and FIDES.

## Figures
- Give each figure the form its content needs (time line, table, nested circles, calendar strip). "Four rounded cards with icons" reads as slop. Hairlines and white space, flat shapes, straight leader lines, no boxes inside boxes.
- Text about 14 px or larger on the 800 px canvas, dark secondary text. Steps on a time line are centred under their icon.
- Draw operators with `plus()`, never a text "+". Align cards in a row with `TOP`. Heed the warning "is wider than the page".

## Prototype
`mvp/` is separate from the live API and imports `backend/app/scoring` unchanged. VNPT services stay in mock mode until keys arrive. Run its 40 tests after any change in `backend/app/scoring`.
