# CLAUDE.md

**Innate** recognises the owner of a digital wallet by how they touch the screen while entering the PIN. Team Odylytics. This file holds the rules and the current state; details live in the documents it points to. Keep it under 150 lines: when something changes, edit the line, do not append a diary.

Folder rules load on their own when you work there: [`backend/CLAUDE.md`](backend/CLAUDE.md), [`contests/vnpt-ai-hackathon/CLAUDE.md`](contests/vnpt-ai-hackathon/CLAUDE.md) (also read it before touching `tools/vnpt/`), [`contests/momo-tech-contest/CLAUDE.md`](contests/momo-tech-contest/CLAUDE.md).

## Where things are
| Folder | Content |
|---|---|
| `backend/` | FastAPI service, scoring core in `app/scoring/`. Vercel project `nhip-api`: **do not move or rename this folder** |
| `web/` | Website, static demo, *Try it* phone app. A second Vercel project: **do not move or rename** |
| `ios-app/` | SwiftUI simulation of VNPT Money with the door and vault, plays against `contests/vnpt-ai-hackathon/mvp` |
| `sdk/` | Recorder for phone keyboards |
| `attacker/` | Bot simulator (four tactics), `adb` attack |
| `research/` | Experiments E1-E40: `EXPERIMENTS.md` is the index, `results/` the tables; `finetune/` (E32) and `deep-model/` are research only |
| `docs/` | `README.md` is the map: `product/`, `design/`, `research/`, `brand/`, `archive/` |
| `contests/` | One folder per contest: `rules/`, `notes/`, `submission/` |
| `tools/` | Builders of the proposal, figures, README pictures and slides |
| `papers/` | Paper PDFs, local and git-ignored (publishers' copyright) |

## Documents of record
Change these first, then whatever quotes them.

| Topic | Document |
|---|---|
| Product flow (door and vault) and what each number means | `docs/product/flow.md` |
| What Innate cannot do | `docs/product/known-limits.md` |
| The live phone app: set-up, copied sentence, locks | `docs/product/phone-app-flow.md` |
| Positioning, what to say and not to say | `docs/product/positioning.md` |
| Every measured figure | `research/EXPERIMENTS.md` and the table it names |
| Licences, assets, AI tools | `THIRD_PARTY_NOTICES.md` |

## State on 26/12/2026
- **VNPT AI Hackathon** (current): round 1 handed in on 26/12 (`submission/round-1/`, frozen); Top 20 on 29/12, round 2 closes 02/01/2027. The round-2 prototype runs in mock mode.
- **MoMo Tech Contest**: closed (top 5, final on 11/12).
- **Live:** website https://innate.odylytics.com, API https://nhip-api-taupe.vercel.app. *Try it* still runs the first version of the flow (PIN scored at the transfer, sentence at a `step_up`, lock with an emailed code). The door and vault flow, with the self-chosen question at the door, exists in the proposal, in `mvp/`, in `ios-app/` and as the static demo.
- **Open:** real consented data, real `adb` bots, the video, a native SDK, the StrokePIN authors' permission, screenshots of the VNPT Money fall-back to the PIN.

## Figures to quote
| Figure | Meaning | Source |
|---|---|---|
| 73% [70, 77], and 85% | Strangers with the PIN **suspected** when 15%, or 25%, of owner entries are suspected too | E36 |
| 70% to 46% | The same share on four digits when the owner types in another run: say it wherever 73% is discussed | E40 |
| 89% and 27% | Live rule (A 0.35, gates on): owner passes silently; stranger with the PIN gets through | E29, "Two gates" |
| 34% and 10% | Copied sentence, one try: strangers through, owners rejected (English, one sitting) | E34 |
| 100% | Simple bots, and replays up to 10% noise, held | E29 |
| 96 people | StrokePIN (older results say 97: one person is in it twice) | E39 |

Older sets are still in old files: 77% and 17% are E29 at A 0.25 without gates (the MoMo deck), 81% and 28% the 10-person E24. Do not mix them. Never multiply 73% with 34%.

## Rules that must not be broken
**Product**
- Models and rules decide. A language model may explain or map an answer, never decide.
- Innate recommends `allow | step_up | hold`; it never locks an account. Locking is the wallet's policy acting on that answer.
- Record only timings, coordinates, key labels, event kinds and counts. Never the PIN of a real account. The one exception is `#/try`, which with consent stores the volunteer's throwaway PIN, name and email; never carry that into the SDK. Touch data is sensitive under Vietnamese law (2025): explicit consent.
- Do not rely on `pressure` or `isTrusted`. Contact size and motion identify the phone, not the person: never an owner claim.
- The owner check asks for more, it is never a gate by itself. The profile updates only after a confident allow with a correct PIN, with the drift cap.

**Evidence**
- Evaluate as in FETA: enrol and test split by time, one device, no impostor data when training the owner model, people split for pairwise models. Headline metric: FAR at FRR 5%.
- Every figure comes from a script in `research/`. Figures on synthetic people never go on slides. Nothing scripted (`#/finale`, `#/demo`) is a result. Never invent interviews, users or data.
- Say "we did not find", not "nobody did". Say "very hard to steal", not "impossible".

**Web**
- Four pages, one name each in code, docs and UI: **Overview** `#/`, **Demo** `#/demo`, **Try it** `#/try`, **Start** `#/start`. Do not bring back the name "collect".
- `#/demo` is always static: no API call, nothing stored (`demoSim.ts`). Accounts exist only on `#/try`.

**Submissions**
- Submission documents (proposal, report, MVP description) are written in **LaTeX** and handed in as PDF. No Word files and no scripts that make them. If a contest accepts only another format, ask the user first.
- Declare every existing asset, open-source library and AI tool. No contest organiser's branding or UI is copied.
- Team, in this order: Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran, Son T. Nguyen. Two members share a name; it is not a mistake. Son T. Nguyen (UI/UX, since 24/12) appears in VNPT material and the root README, not in the MoMo files.

## Language, names, brand
- Documents, code and comments in English. Text for wallet users, test data and the notes for the video and pitch teams stay in Vietnamese.
- The product is **Innate** (earlier names: Nhịp, TIBOM). The Vietnamese word "nhịp" (rhythm) is ordinary language, not a brand. Do not use the phrase "HUMAN Security", a company name.
- Identifiers that say `nhip` stay (`NHIP_*`, `nhip_attacker`, `nhip-api`, `nhip-db`, `nhip_*` in localStorage): renaming them breaks the live service. Rename only together with a redeploy, when asked.
- The logo is the word "innate" alone, mint dot (`docs/brand/asset-pack/logo/`, `tools/assets/lockup-*`, `Wordmark` in `web/src/landing/ui.tsx`). Never put the symbol beside it; the symbol alone is only for the app icon and favicon. `docs/brand/identity-kit.pdf` still shows the old logo.
- Slogan: "Your behaviour is your signature" / "Cách bạn chạm là chữ ký của bạn".

## Licences
Code and documents MIT. `backend/app/models/` and `population_prior.json` derive from StrokePIN: CC BY-NC-SA 4.0, non-commercial, share-alike. Aalto, Touchalytics and CMU state no data licence: research only, nothing derived is shipped.

## Commands
| What | Command, from the repository root |
|---|---|
| Run the API | `cd backend && uv sync && uv run uvicorn app.main:app --reload --port 8000` (Swagger at `/docs`, key `demo-key`) |
| Run the website | `cd web && npm install && npm run dev` |
| Backend tests (94) | `cd backend && uv run pytest -q` |
| Simulator tests (8) | `cd attacker && uv run pytest -q` |
| Website tests (14) and build | `cd web && npm test && npm run build` |
| SDK tests (4) | `node --test sdk/innate-compose.test.js` |
| Prototype tests (40) | `cd contests/vnpt-ai-hackathon/mvp && uv run pytest -q` |
| iOS app tests (33, needs Xcode) | `cd ios-app && xcodebuild test -project Innate.xcodeproj -scheme Innate -destination 'platform=iOS Simulator,name=iPhone 17 Pro'` |
| Deep-model tests (10, needs PyTorch) | `cd research/deep-model && uv sync && uv run python -m pytest -q` |
| Links and paths in the documents | `python3 tools/check_links.py` |
| Proposal | `bash tools/vnpt/build.sh` |

Environment variables: `backend/README.md` and `web/README.md`.

## Working habits
- Merge to `main` only when the user says so. Do not deploy unless asked.
- Commits are authored by the person who runs the session, with the email tied to their GitHub account, or GitHub does not count the work on their profile. For `minhquan-maker`: `git config author.name "Nguyen Minh Quan"` and `git config author.email 219775515+minhquan-maker@users.noreply.github.com`. The AI tool stays as co-author.
- One fact in one place: link to the document of record instead of copying it. Superseded documents go to `docs/archive/` with their date in the name and a note at the top.
- File names in English, lower case, hyphens. Move files with `git mv`, then run `python3 tools/check_links.py`.
- `research/experiments/` and `tools/*` find the repository root by their depth: check the paths in a script when you move it.
