<div align="center">

# Innate

**A human-verification layer for digital-wallet transactions.**
*A PIN can be stolen. Innate touch habits are hard to steal.*

[![Licence: MIT](https://img.shields.io/badge/code-MIT-green.svg)](LICENSE)
[![Models: CC BY-NC-SA 4.0](https://img.shields.io/badge/models-CC%20BY--NC--SA%204.0-lightgrey.svg)](LICENSE-CC-BY-NC-SA-4.0)
![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-3776AB.svg)
![FastAPI](https://img.shields.io/badge/API-FastAPI-009688.svg)
![Status](https://img.shields.io/badge/status-contest%20prototype-orange.svg)

[Live demo](https://innate.odylytics.com) · [API docs](https://nhip-api-taupe.vercel.app/docs) · [Docs index](docs/INDEX.md) · [Experiments](research/EXPERIMENTS.md)

</div>

Innate runs silently when a payment is confirmed. It compares *how* the person touches and types with the owner's enrolled habits and with what real humans look like, and answers two questions before the money moves:

1. **Human or machine?** (accessibility-service malware, `adb`, scripts)
2. **If human, the account owner?** (someone who watched the PIN)

It is a **risk signal**: it recommends `allow | step_up | hold` with reasons and never replaces the PIN, OTP or face check. The wallet decides what to do; the phone app asks for a personal sentence on `step_up` and locks transfers until an emailed code is entered on `hold` ([flow](docs/plan/transfer-lock-flow.md)). No LLM is on the decision path. Built by **Team Odylytics** (Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran) for the MoMo Tech Contest 2026 ("innate" = *bẩm sinh*).

## How it works

```
Enrol     enter the PIN 3-5 times -> a small habit template (means + spreads, no content)
Payment   human-vs-bot + owner match + replay check + context -> allow | step_up | hold
Unsure    step_up: the user types a personal sentence chosen at set-up (SDK option: a short random phrase, Innate Challenge)
Hold      the wallet locks transfers until a code emailed to the owner is entered
```

| Check | Compares | Catches |
|---|---|---|
| Human vs machine | session vs real-human patterns | scripts, `adb`, naive malware |
| Owner match | session vs the owner's template | someone who knows the PIN |
| Replay | session vs the account's own past sessions | malware that recorded real input |

## What is inside

| Folder | What |
|---|---|
| `backend/` | FastAPI scoring service, scoring core (`app/scoring/`), tests |
| `attacker/` | Bot simulator (4 tactics) and real-phone `adb` attack |
| `web/` | Landing page, demo wallet, guided story, data-collection page (one Vite app) |
| `sdk/` | Phone text-input recorder and keyboard probe |
| `research/` | Experiments E1-E32 with code and result tables |
| `submission/`, `tools/` | Generated hand-in pack and its build scripts |
| `dl/` | Research-only deep model (not in the product) |
| `docs/` | Plans, positioning, research notes, brand kit |

## Measured results

All numbers come from public data of other people (StrokePIN, Aalto, CMU DSL), **not yet from our own users**, and all bots are generator-made. Details and caveats: [`research/EXPERIMENTS.md`](research/EXPERIMENTS.md).

| Question | Result |
|---|---|
| Owner match, 97 people, attacker knows the PIN | EER 0.160 to **0.140** with the learned model; false-accept at FRR 5%: 0.549 to **0.316** |
| Whole system (E29, 5-fold CV by person) | owner allowed 77%; PIN-knowing stranger allowed **17%**; naive bots and replay up to +-10% noise: **100% held** |
| Adaptive attackers | replay with +-15-30% noise allowed 27-56%; a bot that knows the victim's template allowed 77-89% |
| Latency (local) | `/score` p50 3.7 ms |

The owner signal is weaker than papers suggest: use it to trigger step-up, never as a gate. Known limits (adaptive attackers, no re-enrolment flow, web SDK blind spots, interim models) are listed in [`CLAUDE.md`](CLAUDE.md) and the docs.

## Quick start

Python 3.11+ and [`uv`](https://docs.astral.sh/uv/).

```bash
cd backend && uv sync --extra ml
uv run uvicorn app.main:app --reload --port 8000   # Swagger at /docs, local key: demo-key
uv run pytest -q
cd ../web && npm install && npm run dev            # website + demo wallet
```

Experiments need the datasets downloaded separately: see [`docs/research/datasets.md`](docs/research/datasets.md). The `NHIP_` env prefix and `nhip-api` deploy name are legacy and kept so the live service does not break.

## Privacy

Only timings, coordinates, event kinds and character counts are stored: never PIN content, amounts, recipients or message text. Touch dynamics are sensitive data under Vietnam's 2025 personal-data law, so collect them only with explicit consent.

## Licence

- **Code and documents: MIT** ([`LICENSE`](LICENSE)).
- **Models and population prior: CC BY-NC-SA 4.0** ([`LICENSE-CC-BY-NC-SA-4.0`](LICENSE-CC-BY-NC-SA-4.0)). `backend/app/models/` and `backend/app/scoring/population_prior.json` are derived from the StrokePIN dataset (Nankai University), so they are non-commercial and share-alike. The MIT code runs without them (rule fallback), but commercial use of the models needs permission from the StrokePIN owner.
- Third-party libraries, fonts, avatars and datasets keep their own licences: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

Code, experiments and docs were assisted by Claude Code (Anthropic); every reported number comes from code in `research/`.

<div align="center">

Powered by **Odylytics**

</div>
