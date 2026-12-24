<p><img src="web/public/brand/lockup.svg" alt="innate" height="44"></p>

# Innate: human verification for digital wallets

*Your behavior is your signature.* Powered by **Odylytics** · Team: Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran · MoMo Tech Contest 2026 · Topics: Cybersecurity + Anti-fraud

Innate is a risk-scoring layer for wallet transfers: a small machine-learning model (rules plus LightGBM, no LLM), delivered as an SDK and a scoring API. It runs silently when a payment is confirmed. It scores how the person touches and types and answers two questions before the money moves: is this a **human or a bot** (Accessibility malware, `adb`, scripts), and if human, is it **the owner**? The result is `allow`, `step_up` or `hold`, each with a plain-language reason. Innate only recommends; locking is the wallet's own policy acting on a `hold` (the Try it page locks transfers until a code emailed to the owner is entered). It complements PIN, OTP and face checks and does not replace them.

## 1. Try it

| | |
|---|---|
| Demo website | **https://innate.odylytics.com/**. On a computer: the Demo button opens two cases (`/#/demo?choose=1`), each played automatically or step by step; the static demo wallet is at `/#/demo` (no login, nothing is sent, decisions are illustrative). On a phone the bare address opens a chooser (`/#/start`): the overview and demo, or **Try it** at `/#/try` (the phone page scored live by the API) |
| Scoring API | https://nhip-api-taupe.vercel.app (the hostname keeps our earlier project name, Nhịp, so the live deploy does not break) · Swagger at `/docs` · status at `/health` |
| Credentials | Demo wallet and story: none. Try it: sign up with your own email and a password, then make up a throwaway 6-digit practice PIN; do not reuse a real PIN or password. The SDK key is built into the website |

Try it, on a phone (live scoring): sign up; type your practice PIN 5 to 10 times while an accuracy bar shows how well Innate would stop someone who knows it; copy 3 short sentences shown by the server, letter by letter (their typing rhythm becomes your typing profile); then send a transfer. The server checks the PIN first, then Innate scores the rhythm. A `step_up` shows a new sentence to copy and compares how you type it with your profile: one miss locks transfers. A `hold`, or 5 wrong PINs, also locks transfers. To unlock, enter the 6-digit code emailed to the account (email is a temporary recovery channel): after 5 wrong PINs the code is used to set a new PIN and type it 5 to 10 times again; after a hold or typing lock it unlocks, with a "forgot your PIN" option. Hand the phone to someone who knows your PIN to see the difference, or press "Simulate a bot attack": a bot that knows your PIN types it like a script, the live models score it (it is held), and your account is not locked. Demo on a computer (static): pick Case 1 (malware taps the PIN at 2 a.m.: hold) or Case 2 (someone who knows the PIN: step_up, copy a sentence), play it automatically or step through it, then watch the other case. The demo wallet at `/#/demo` opens with the owner's rhythm already set and replays both attacks. Those decisions are illustrative, not scored. The product stays online until 11 Dec 2026. Check it any time with `python backend/scripts/check_online.py <API URL>`.

## 2. How it works

Features (timing, coordinates, event type, character count) feed three checks, fused into one decision; the human and owner checks also stand on their own. No LLM sits on the decision path.

- **Human or bot:** rules plus a LightGBM model trained on real people and simulated bots, and a replay check against the account's recent sessions.
- **The owner:** normalized distance to the enrollment template with population shrinkage, then a LightGBM model on the deviations.
- **Fusion:** weighted risk score with thresholds A (0.35) and B (0.55), plus two checks that also stand on their own (since 01/12): a human (bot) or owner score under 0.5 turns an allow into a step_up, never a hold (`NHIP_GATES`); Vietnamese or English reasons.
- **Step-up typing check:** when unsure, the page shows a short Vietnamese sentence (server-issued, signed, single-use token) to copy. The text must match (tone marks and typos tolerated) and its typing rhythm is compared with a profile of 3 sentences copied at set-up (method of the Innate Challenge experiment below; the threshold is not yet calibrated). Only timing is kept, never the text.

Design notes: [`docs/plan/how-it-works.md`](docs/plan/how-it-works.md), positioning: [`docs/plan/positioning.md`](docs/plan/positioning.md).

**Language note.** The README, the design notes in `docs/`, the research log in `research/` and the code comments are all in English. The Vietnamese you will still find is product content: the decision reasons and explanations shown to wallet users, the Vietnamese version of the website, and Vietnamese typing test data (Telex/VNI, challenge phrases).

## 3. Run locally

```bash
cd backend && uv sync && uv run uvicorn app.main:app --reload --port 8000   # Swagger at /docs, default key demo-key
uv run pytest -q                                                            # backend tests
cd ../attacker && uv sync && uv run pytest -q                               # bot simulator tests
cd .. && node --test sdk/innate-compose.test.js                             # phone input SDK tests
cd web && npm install && npm test && npm run dev                            # website and demo wallet (Vite)
```

Environment: `DATABASE_URL`, `NHIP_API_KEYS` (SDK), `NHIP_OPS_KEYS` (ops endpoints: flagged sessions, labels), `NHIP_ML_KEYS` (ML export), `NHIP_CORS_ORIGINS`, `NHIP_THRESHOLD_A/B`, `NHIP_GATES` (on by default: a human or owner score under 0.5 asks for one more step instead of allowing; `off` = the weighted sum alone), `RESEND_API_KEY` + `NHIP_MAIL_FROM` (unlock-code email; unset = the code is only logged, dev only), `NHIP_CHALLENGE_SECRET` (signs the sentence tokens), `NHIP_TYPING_MAX_DIST` (typing-check threshold, uncalibrated), `NHIP_HUMAN_MODEL=off`, `NHIP_OWNER_MODEL=off`, `NHIP_POP_PRIOR=off`, `NHIP_REPLAY_THRESHOLD`. The `NHIP_*` prefix is a legacy identifier kept so the live deployment keeps working.

## 4. Stack

Python 3.11+, FastAPI, SQLAlchemy (SQLite locally, Postgres in production), LightGBM models evaluated by a pure-Python reader (`backend/app/scoring/lgbm_text.py`, so the server needs no native libraries), React 18 + TypeScript + Vite website in `web/`, a JavaScript SDK, and a phone input SDK (`sdk/innate-compose.js`). Hosting: Vercel (API and web) and Neon Postgres.

## 5. Assets, open-source libraries, AI tools and data

### Open-source libraries
| Library | Used for |
|---|---|
| FastAPI, Uvicorn, SQLAlchemy, psycopg (LGPL-3.0, used unmodified) | Backend API and storage |
| LightGBM, NumPy, scikit-learn, pandas | Training and experiments in `research/` only; the backend reads the model file with `lgbm_text.py` (our code) |
| React, React DOM, Vite, TypeScript, Vitest, Lenis, Tailwind CSS, qrcode-generator | Website and demo wallet in `web/`. Avatars are Open Peeps by Pablo Stanley, CC0 1.0 |
| pytest, httpx | Tests |

### Data
| Source | Used for | License / terms |
|---|---|---|
| **StrokePIN** (Yao & Wang, IEEE TDSC 2026, DOI 10.21227/thft-4721) | Owner evaluation, human/bot training, `population_prior.json` | **CC BY-NC-SA 4.0**. The models in `backend/app/models/` and the prior are derivatives, so they are released under CC BY-NC-SA 4.0 (`LICENSE-CC-BY-NC-SA-4.0`); the source code and documents are MIT (`LICENSE`). Commercial use of the models needs the data owner's permission |
| CMU DSL-StrongPassword (Killourhy & Maxion 2009) | Few-shot experiments in `research/` | No license stated; cite DSN-2009. Nothing derived ships |
| Touchalytics (Frank et al. 2013) | Swipe-rule checks in `research/` | No license stated. Nothing derived ships |
| Aalto typing37k (Palin et al. 2019) | Typing experiments and the TypeFormer fine-tune in `research/` | No data license stated. Nothing derived ships |
| Team-collected data | Consented volunteers via `/#/try` | Consent form; timing, tap position, contact size and event types, plus name, email, a password hash, a throwaway practice PIN and the key timing of the copied sentences, never their text (Try it page only). Collection is ongoing; no figure in this README or the slides uses it |

Bots in `attacker/` are generated by our simulator (4 tactics), not real malware.

### Other assets
| Asset | Source | Notes |
|---|---|---|
| Website design system and frame | **Movago**, an earlier demo site by a team member (Odylytics), reused: `styles.css`, `ui.tsx`, `smooth.ts`, `sound.ts`, `Intro.tsx`, `StoryBar.tsx` | Innate content, wallet, SDK, API client, pages and illustrations are new |
| Innate logo, symbol, wordmark, backgrounds, palette | Innate Brand Identity Kit v1.0 and the brand asset pack (`docs/brand/asset-pack/`, also `web/public/brand/`), made by the team | No third-party brand or logo is used |
| Odylytics logo | Odylytics Brand System, owned by the team | Used on slides and documents as "Powered by Odylytics" |
| Layout reference | Movora template (Framer Marketplace) via Movago `DESIGN.md` | Grid, spacing and shapes only; no images, logos or text |
| Fonts | Sora, Manrope, Be Vietnam Pro, JetBrains Mono (SIL OFL, Google Fonts) | Be Vietnam Pro for Vietnamese text on the website |

Full list with how each was checked: `THIRD_PARTY_NOTICES.md`.

### AI tools
| Tool | Used for |
|---|---|
| Claude Code (Anthropic, Claude Sonnet 5.5) | Writing code, experiments, documents and paper review. Every reported number comes from code in `research/` that can be re-run |
| **TypeFormer** (Stragapede et al., MIT; pretrained on Aalto) with PyTorch | Research only, in `research/finetune/`: fine-tuned on StrokePIN and compared with LightGBM. **Not in the API.** Third-party code stays in `research/external/` and is not packaged |

### Papers
Not included in the package; DOIs are in `docs/research/paper-report.md`: Zheng 2014, Buschek 2015, Killourhy & Maxion 2009, Georgiev 2022 (FETA), Acien 2021, Fratantonio 2017, Khan 2018, Wang 2026 (ActReal), Stragapede 2024 (TypeFormer).

## 6. Results (public real-human data, not team-collected)

In short: on 97 real people the owner passes silently 77% of the time, and a person who knows the PIN gets through 17% of the time (a PIN alone lets 100% through). These figures use the score alone at threshold A = 0.25; the live rule since 01/12 (A = 0.35 plus the two checks) was measured on the same data: the owner passes silently 89% of the time and a person who knows the PIN gets through 27% of the time (E29, "Two gates" table; the impostor used a different phone). Bots that copy a rhythm are the weak spot (27 to 89% pass). EER (equal error rate) is the error rate at which wrongly accepted and wrongly rejected people are equal: lower is better.

| Test | Result |
|---|---|
| Owner check, StrokePIN, 97 people, PIN-knowing impostor, 3 enrollments, split by person | Baseline distance: EER 0.160, impostor passes 54.9% at 5% owner rejection. **Learned model: EER 0.140, 31.6%.** |
| Human vs bot (real humans, simulated bots) | Naive bots 100%; replay 12–26% for the classifier alone; population-sampling bots 20–73% |
| Replay check (threshold 0.07) | Catches 100% of replays with noise up to ±10%, 28% at ±15%, 0% from ±20%. Human false-positive rate about 0.2% at 4 past sessions (extrapolated about 3% at 50) |
| Innate Challenge (2,260 people typing sentences, timing only) | Impostor passes at 5% rejection: 81% (6 keys) → 49% (30 keys). Vietnamese phrases not yet measured on Vietnamese typists |
| Swipe rule (Touchalytics, 41 people) | "Uniform speed" rule flags 0 human strokes and catches 100% of uniform simulated swipes; swipe-based owner matching is near chance (AUC 0.48–0.60) and was dropped |
| Digraph normalization (Aalto, 1,000 people) | No meaningful gain (EER 0.249 → 0.238), not shipped |
| **Full system, 97 people, 5-fold by person** (`research/experiments/e29_cv_end_to_end.py`) | With learned models: PIN-knowing impostor allowed 17% [15, 19], owner allowed 77%, template-aware bot 77–89%. Rules only: impostor allowed 89% |
| Adaptive bots (same script) | Replay with ±15–30% noise passes 27–56%; template-aware bots 77–89% |
| **Fine-tuned TypeFormer** (Aalto → StrokePIN; 60 train, 7 validation, 30 unseen test people; 3 enrollments) | Before: EER 0.292, impostor passes 70.6%. **After: EER 0.203, 41.8%.** Single run and split, no confidence interval, not directly comparable with the 97-person rows, not in the API |
| Team-collected data | Not used in any figure above (collection ongoing) |

Details and rerun instructions: [`docs/research/ai-research.md`](docs/research/ai-research.md) and `research/`.

## 7. Package layout

```
backend/   API, models, tests            attacker/   bot simulator (4 tactics, adb)
web/       website, demo, Try it page    sdk/        phone input SDK
research/  experiments and results       docs/       plans, explanations, research
tools/     builds the submission files
```

Excluded from the zip: `papers/` (copyrighted PDFs), `research/data/` and `research/external/` (third-party data and code), `.env*`, `*.db`, `.venv`, `__pycache__`.

## 8. Privacy and legal

The product SDK sends only timing, coordinates, event types and character counts, never a real PIN, amount or message text. The Try it page (`/#/try`) also stores, with consent, name, email, a password hash, the digits of a throwaway practice PIN the tester makes up (the server needs them to check the PIN), and the key timing of the sentences the tester copies (never the text). Touch and typing data is treated as sensitive under Vietnam's Personal Data Protection Law 2025 and Decree 356/2025 (effective 1 Jan 2026); volunteers consented through the form in `docs/plan/thu-du-lieu-doi.md`. No third-party logo or brand name appears in the product; the demo UI is illustrative.
