<div align="center">

<a href="https://innate.odylytics.com"><img src="docs/images/banner.png" alt="innate. Your behaviour is your signature. Silent owner verification for digital wallets" width="100%"></a>

<br>

[![Website](https://img.shields.io/badge/website-innate.odylytics.com-0F4F4C)](https://innate.odylytics.com)
[![API](https://img.shields.io/badge/API-FastAPI-11B88F)](https://nhip-api-taupe.vercel.app/docs)
[![Code: MIT](https://img.shields.io/badge/code-MIT-2E9E6B)](LICENSE)
[![Models: CC BY-NC-SA 4.0](https://img.shields.io/badge/models-CC%20BY--NC--SA%204.0-84908F)](LICENSE-CC-BY-NC-SA-4.0)

[Try it](#try-it) · [How it works](#how-it-works) · [Results](#measured-results) · [Roadmap](#roadmap) · [Quick start](#quick-start) · [Documentation](docs/README.md)

</div>

A PIN tells a wallet whether six digits are right. It does not tell who typed them. **Innate recognises the owner of a wallet by how they touch the screen while entering the PIN**: how long each key is held, the pause between keys, where the finger lands. It answers two questions before money moves:

1. **Is this a person or a machine?** Malware that taps for the user, scripts, replayed input.
2. **If a person, is it the owner?** Someone who watched the PIN, or picked up the phone.

Innate is a risk signal. It recommends the next check and gives the reason; the wallet keeps the final decision. The decision comes from small models and explicit rules (LightGBM, no language model).

## Try it

| | |
|---|---|
| **On a phone** | Open [innate.odylytics.com](https://innate.odylytics.com) and choose *Try it*: sign up, type a throwaway PIN 5 to 10 times, copy 3 short sentences, then send demo money. Every transfer is scored live. Hand the phone to a friend who knows your PIN and compare |
| **On a computer** | [Demo wallet](https://innate.odylytics.com/#/demo): the door and the vault below, played out in three cases. No sign-up; decisions are illustrative and nothing is sent |
| **Scoring API** | [Swagger](https://nhip-api-taupe.vercel.app/docs) |

## How it works

Innate scores the PIN **once, at the door**, and the score stays with the session until money is about to leave **the vault**. The names below follow the integration we propose for VNPT Money; the full rules are in [`docs/product/flow.md`](docs/product/flow.md).

### The door: signing in

A face scan that matches opens the wallet as it does today. After three failed scans the wallet falls back to the PIN, and that single entry is what Innate scores.

<img src="docs/images/door.png" alt="The door: after three failed face scans the PIN is scored once. The owner goes in, a suspected stranger is asked a question the owner chose, a suspected machine is stopped" width="100%">

### The vault: sending money

The PIN is not asked again. Innate combines the score from the door with what the app knows about the transfer, and picks the one check that fits the suspected cause.

<img src="docs/images/vault.png" alt="The vault: low risk gets an OTP, a suspected stranger a live face check, a coached customer two or three questions, a remote-controlled phone a hold" width="100%">

### What exists today

| Part | State | Where |
|---|---|---|
| Scoring core: person or machine, owner or stranger, replay, fusion, reasons | **Live** | [`backend/`](backend/README.md) |
| *Try it* phone app | **Live**, with the first version of the flow: the PIN is scored at the transfer, a doubtful one asks for a copied sentence, a lock is lifted by an emailed code ([details](docs/product/phone-app-flow.md)) | [`web/`](web/README.md) |
| Demo wallet with the door and the vault | **Live**, static walkthrough | [`web/`](web/README.md) |
| Door and vault with eKYC, SmartBot and a staff desk | **Prototype**. The rhythm is really scored; the VNPT services are simulated until we receive keys | [`mvp/`](contests/vnpt-ai-hackathon/mvp/README.md) |
| Native SDK for Android and iOS | Not built | |
| Self-chosen question at the door, copied-sentence threshold for Vietnamese, rules for a coached customer | Designed, not measured | [`flow.md`](docs/product/flow.md) |

## Measured results

Everything below was measured on public data from real people, **not on our own users yet**, and every bot comes from our own simulator. Each figure links to the table a script produced.

| Question | Result | Source |
|---|---|---|
| A stranger knows the PIN. Are they suspected? | **73%** are (95% range 70 to 77), when the bank accepts suspecting 15% of owner entries by mistake. At 25%, for a large transfer to a new recipient: **85%**. Owner and template come from the same typing run | [E36](research/results/e36_friction_budget.md) |
| The same question when the owner types in another run | On four shared digits the share falls from 70% to **46%** (range 41 to 54). Another day is not measured yet | [E40](research/results/e40_other_run.md) |
| The rule the live API runs, known recipient | The owner passes silently **89%** of the time. A stranger with the PIN gets through **27%**, against 100% with a PIN alone | [E29](research/results/e29_cv_end_to_end.md) |
| Simple bots, and replays with up to 10% noise | **100%** held | [E29](research/results/e29_cv_end_to_end.md) |
| Copying one sentence | **34%** of strangers still pass, 10% of owners are rejected (English sentences) | [E34](research/results/e34_typing_threshold.md) |
| Time to score, on our machine | **3.7 ms** median | [E26](research/results/e26_latency.md) |

**What it does not do yet.** A replay with 15% noise gets through 57% of the time, and a bot that knows the owner's profile 82%. The owner check weakens when the owner types at another moment (E40), and owner and stranger on one shared phone are not measured for the PIN. The self-chosen question at the door has no measurement yet. The PIN and the copied sentence have not been measured together, so their rates must not be multiplied. Innate cannot see someone who takes the phone after the owner has signed in. The full list is in [`docs/product/known-limits.md`](docs/product/known-limits.md).

## Roadmap

<img src="docs/images/roadmap.png" alt="Four steps: silent run, the door, the vault, expansion, each with a condition for going on" width="100%">

A step starts only when the one before it has met its target. Before the first step we still need:

- [ ] a first test with consenting volunteers, over two days, on the same phone;
- [ ] the VNPT services connected for real;
- [ ] models trained on data we may use commercially, or the StrokePIN authors' permission;
- [ ] a native SDK, and a pilot partner. No agreement exists today.

## Repository

| Folder | Content |
|---|---|
| [`backend/`](backend/README.md) | FastAPI service and the scoring core, `app/scoring/` |
| [`web/`](web/README.md) | Website, demo wallet and the *Try it* phone app |
| [`ios-app/`](ios-app/README.md) | iPhone app that plays the door and the vault against the prototype. A simulation of VNPT Money, not a VNPT app |
| [`sdk/`](sdk/README.md) | Recorder of typing on phone keyboards, and a page to test it |
| [`attacker/`](attacker/README.md) | Bot simulator with four tactics, and a real attack over `adb` |
| [`research/`](research/README.md) | Experiments E1 to E39: code, result tables, model training |
| [`docs/`](docs/README.md) | Product, design and research notes, brand kit |
| [`contests/`](contests/README.md) | What we handed in: VNPT AI Hackathon 2026, MoMo Tech Contest 2026 |
| [`tools/`](tools/README.md) | Scripts that build the proposal, its figures and the slides |

## Quick start

Python 3.11+, Node 20+ and [`uv`](https://docs.astral.sh/uv/). The API runs on SQLite, with the local key `demo-key`.

```bash
cd backend && uv sync && uv run uvicorn app.main:app --reload --port 8000
```

```bash
cd web && npm install && VITE_API_URL=http://localhost:8000 VITE_SDK_KEY=demo-key npm run dev
```

Tests, each from the repository root:

| Command | Tests |
|---|---|
| `cd backend && uv run pytest -q` | 94 |
| `cd attacker && uv run pytest -q` | 8 |
| `cd web && npm test` | 14 |
| `node --test sdk/innate-compose.test.js` | 4 |
| `cd contests/vnpt-ai-hackathon/mvp && uv run pytest -q` | 31 |
| iPhone app: needs a Mac with Xcode, see [`ios-app/`](ios-app/README.md#tests) | 31 |

The experiments need public datasets that are downloaded separately ([`docs/research/datasets.md`](docs/research/datasets.md)). Names that still say `nhip`, such as the `NHIP_*` variables and the API address, come from an earlier project name and are kept so the live service does not break.

## Privacy

The product records timings, coordinates, event kinds and character counts: never a PIN, an amount, a recipient or a message. The *Try it* page is the exception and says so before sign-up: with consent it also keeps a name, an email, a password hash, the throwaway PIN and the timing of the copied sentences. Touch behaviour is sensitive data under Vietnam's 2025 personal data law, so it is collected only with explicit consent.

## Licence

- **Code and documents:** [MIT](LICENSE).
- **Models:** [CC BY-NC-SA 4.0](LICENSE-CC-BY-NC-SA-4.0). `backend/app/models/` and `population_prior.json` derive from the StrokePIN dataset (Nankai University), so they are non-commercial and share-alike. The code also runs without them, on rules alone.
- **Everything else** (libraries, fonts, icons, datasets, logos): [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

## Team

**Odylytics:** Quan M. Nguyen, Quan M. Nguyen, Nghia T. Tran, Son T. Nguyen.

Code, experiments and documents were written with the help of Claude Code (Anthropic). Every reported figure comes from a script in `research/`.
