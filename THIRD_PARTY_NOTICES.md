# Third-party components, datasets and licences

> Checked on **2026-11-25**, paths updated 24/12/2026 (by reading the pages, READMEs and package metadata named in each row). Not legal advice. The contest requires every existing asset, open-source library, AI tool and data source to be declared; keep this file current.
> Licence of this repository: code and documents **MIT** (`LICENSE`); the StrokePIN-derived models and prior **CC BY-NC-SA 4.0** (`LICENSE-CC-BY-NC-SA-4.0`). Third-party components keep their own licences.

## 1. Datasets (research data is NOT shipped in the submission; only models derived from StrokePIN are)

| Dataset | Owner / citation | Licence found | Where we use it | Ships in the repo/zip? | Action |
|---|---|---|---|---|---|
| **StrokePIN** | Yao & Wang, IEEE TDSC 2026, DOI 10.1109/TDSC.2026.3667918 (Nankai University). https://github.com/Litraveler/StrokePIN | **CC BY-NC-SA 4.0**. Dataset README: non-commercial use free with attribution, derivatives under the same licence; **commercial use needs written authorisation** (jingyuyao@mail.nankai.edu.cn). It also states "Anonymization has been completed". (The IEEE DataPort page title says "Creative Commons Attribution": we follow the stricter README.) | E4b, E5b, E9, E10, E12, E23, E24; training of the shipped models (`human_lgbm.*`, `owner_lgbm.*`) and `population_prior.json` | **Derived models and prior: yes**, plus `contests/vnpt-ai-hackathon/mvp/teller/budget_table.json` (hence these files are CC BY-NC-SA). Raw data: no (`research/data/` is git-ignored) | Cite; keep the licence; ask the owner before any commercial use |
| **KDUA-Mobile v1.0** | Yevtushenko (2026), DOI 10.5281/zenodo.23691797. https://github.com/evtushenkoserhii/keystroke-dynamics-ua-mobile | **CC BY 4.0** (data), MIT (code) | E37 | No: research tables only, no model shipped | Cite; do not re-identify participants |
| **Aalto typing37k** | Palin, Feit, Kim, Kristensson, Oulasvirta, MobileHCI 2019. https://userinterfaces.aalto.fi/typing37k/ | **No data licence stated.** The page and the paper say the code and dataset are made "openly available"; the page names the ERC funding and contact (Antti Oulasvirta). Only the capture software in `source_code.zip` has a licence (MIT). | E11, E12, E13, E21/E21b, E22 (typing rhythm of real typists, research only) | **No** (neither data nor derived models) | Cite the paper. Treat as "openly available for research"; **ask the authors in writing** if any derived data or model is ever redistributed. The experiments publish only aggregate tables |
| **Touchalytics** | Frank, Biedert, Ma, Martinovic, Song, IEEE TIFS 8(1), 2013. http://www.mariofrank.net/touchalytics/ | **No licence stated** on the page or in `readme_data.txt`; data offered for download; the page lists the 2013 paper as the corresponding publication and says not to test with the label columns of the feature files. | E19 (swipe rule and owner check). The swipe rule threshold (speed CV < 0.3) was chosen by looking at this data; no data or model is derived from it | **No** | Cite; contact the author if redistribution or a derived dataset is ever needed |
| **CMU DSL-StrongPassword** | Killourhy & Maxion, DSN 2009. https://www.cs.cmu.edu/~keystroke/ | **No licence stated**; the site asks users to cite the DSN-2009 paper | E1/E2 (few-shot proxy), research only | **No** | Cite |

## 2. Software libraries

Python (`backend/pyproject.toml`, `attacker/pyproject.toml`; licences from installed package metadata):

| Package | Licence | Note |
|---|---|---|
| FastAPI, SQLAlchemy, pydantic, pytest | MIT | |
| Uvicorn, Starlette, httpx | BSD-3-Clause | |
| **psycopg / psycopg-binary** | **LGPL-3.0-only** | Used unmodified as a dependency (Postgres driver); not copied into this repo. Keep it replaceable (do not vendor it) |
| LightGBM | MIT | Model training (`research/`) and equivalence checks in tests (dev dependency). **Not run in the product:** `backend/app/scoring/lgbm_text.py` (the team's code) reads the text model file in pure Python |
| NumPy, scikit-learn, pandas | BSD-3-Clause (NumPy bundles BSD/0BSD/MIT/Zlib/CC0 parts) | `research/` only (not a runtime dependency of the backend since 26/11) |

Web (`web/package.json`; licences from the npm registry):

| Package | Licence |
|---|---|
| React, React DOM, Lenis, Vite, Vitest, @vitejs/plugin-react, qrcode-generator | MIT |
| TypeScript | Apache-2.0 |
| Tailwind CSS, @tailwindcss/vite (landing page only; devDependencies in `web/package.json`) | MIT |

Prototype for the VNPT hackathon (`contests/vnpt-ai-hackathon/mvp/`): FastAPI (MIT), Uvicorn (BSD-3-Clause), python-multipart (Apache-2.0). The VNPT eKYC, SmartBot and SmartVoice services are called over their APIs once keys arrive; none of their code is in this repository.

Build tools, not shipped: Tectonic (MIT) or XeLaTeX with the LaTeX packages named in `innate.sty`, Playwright (Apache-2.0), PptxGenJS (MIT). Research only: PyTorch (BSD-style), ONNX Runtime (MIT), einops (MIT).

Research-only code in `research/external/` (git-ignored, not shipped): **TypeFormer** (MIT, Stragapede et al.).

## 3. Design, fonts, images, sound

| Asset | Source | Licence | Note |
|---|---|---|---|
| Avatars (`web/public/avatars/*.svg`) | "Open Peeps" by Pablo Stanley (busts peep-25, 43, 46, 66, 67, 78), exported as SVG from Figma | **CC0 1.0** (verified 27/11 on https://www.openpeeps.com/) | No attribution required; credited anyway |
| Diagram icons (`tools/vnpt/icons/*.svg`, in the VNPT proposal figures and the README pictures) | Phosphor Icons 2.1.1 (duotone), https://phosphoricons.com/ | **MIT** (`tools/vnpt/icons/LICENSE`) | Keep the licence file with the icons |
| VNPT AI logo (`tools/vnpt/vnpt-ai-white.svg`, title panel of the VNPT proposal) | Traced from the logo on the contest website | Trademark of VNPT | Shown only to name the contest; no endorsement implied |
| Figures 1, 5 and 6 of the VNPT proposal, `research/results/e39_touch_signature.json` | Touches of two people, score histograms and the trade-off curve from StrokePIN (Yao, Wang) | CC BY-NC-SA 4.0 | Credited in the document; the figures keep the same licence |
| Fonts Sora, Manrope, Be Vietnam Pro, JetBrains Mono | Google Fonts: loaded from fonts.googleapis.com on the website; font files in `tools/fonts/` (Sora, Manrope) and `ios-app/Innate/Fonts/` (Manrope) | SIL Open Font License 1.1 (per Google Fonts; the files name it themselves) | Sora has no Vietnamese glyphs; Vietnamese text uses Be Vietnam Pro, in the iPhone app Manrope |
| Icons and the "Merry Christmas" font of the iPhone app | SF Symbols and Noteworthy, both part of iOS | Apple, for apps on its platforms | Used through the system, no copy in this repository |
| Design system and frontend shell | **Movago web demo by team Odylytics** (one of this team's members), reused: `styles.css`, `ui.tsx`, `smooth.ts`, `sound.ts`, `Intro.tsx`, `StoryBar.tsx`, ... | Own work, earlier project | **Declared as a pre-existing asset** (see `web/README.md`). All Innate content, wallet, SDK, API client, pages and line art are new |
| Layout reference | Movora template (Framer Marketplace), via Movago's `DESIGN.md` | Third-party commercial template | Grid, spacing, shapes only; no Movora images, logos or text |
| Sound | Generated in the browser with the Web Audio API (`web/src/sound.ts`), no audio files | n/a | |
| Team photos (`tools/assets/team/`, `tools/vnpt/team/`) | Photos of the team members | All rights reserved by the people pictured; **not** covered by MIT | Final MoMo deck and the title panel of the VNPT proposal |
| HCMUT and UTS logos (`tools/assets/hcmut.png`, `uts.png`) | The universities | Their trademarks; not covered by MIT | Shows the members' universities |
| Event logos inside the final MoMo deck: MoMo, Tech Contest, TechDay, AWS, G-AsiaPac, Noventiq | The event's organisers and sponsors | Trademarks of their owners; **not** covered by MIT | Only in the final MoMo deck (`Innate-slides-final-v2`). The product and the website use no MoMo logo or interface |

## 4. AI tools

| Tool | Use |
|---|---|
| Claude Code (Anthropic), models Claude Sonnet 5.5 and, for the iPhone app, Claude Opus 5.6 | Code, experiments, documents, paper review. Every reported number is produced by code in `research/` and can be re-run |
| Claude (Anthropic) web search and the claude.ai Artifact feature | Related-work search; private helper pages (progress report, result charts, flow diagram, statistics chart, phone keyboard probe) |

## 5. Papers

`papers/` (52 PDFs, the team's reading list) belongs to the publishers and is **not in this repository** since 08/12/2026: it is git-ignored and kept as local copies only (older commits still contain them). Titles and DOIs are in `docs/research/paper-report.md`.
