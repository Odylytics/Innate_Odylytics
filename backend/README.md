# Backend: the scoring API

FastAPI and SQLAlchemy; SQLite locally, Postgres (Neon) when deployed. The scoring core is `app/scoring/`. Notes for contributors: [`CLAUDE.md`](CLAUDE.md). What it cannot do: [`../docs/product/known-limits.md`](../docs/product/known-limits.md).

This service runs the first version of the flow (the PIN is scored at the transfer, [`phone-app-flow.md`](../docs/product/phone-app-flow.md)). The [VNPT prototype](../contests/vnpt-ai-hackathon/mvp/README.md) imports the same scoring core for the door and vault flow ([`flow.md`](../docs/product/flow.md)).

## Running instance

| | |
|---|---|
| URL | https://nhip-api-taupe.vercel.app |
| Swagger | https://nhip-api-taupe.vercel.app/docs → **Authorize** → enter an API key |
| API key | Three keys by role (SDK, ops, ML), in `backend/.env.deploy-key` on the API owner's machine, never committed |
| Infrastructure | Vercel project `nhip-api`, Singapore region (`sin1`); Neon DB `nhip-db` (free tier, Singapore), attached via the Vercel Marketplace |
| Latency | Measured 23/11: 16–21 ms per scoring call on the server, 125–150 ms round trip from Vietnam |
| Check | `python backend/scripts/check_online.py https://nhip-api-taupe.vercel.app`: both learned models must be loaded |

Redeploy (only the API owner, on request): `cd backend && vercel deploy --prod`. The name `nhip` comes from an earlier project name and is kept so that nothing breaks.

## Run

```bash
cd backend && uv sync && uv run uvicorn app.main:app --reload --port 8000
```

- Swagger: http://localhost:8000/docs (`/` also redirects here) → click **Authorize**, enter `demo-key` (the SDK key). To try the dashboard/export locally, also set `NHIP_OPS_KEYS` / `NHIP_ML_KEYS`.
- Tests: `uv run pytest -q` (94 tests, about 15 seconds, run from `backend/`). SQLite in tests has foreign-key checks turned on to match Postgres.

### Environment variables

| Variable | Default | Notes |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./nhip.db` | Set automatically by Neon on Vercel; `postgres://` is automatically switched to the psycopg driver |
| `NHIP_API_KEYS` | `demo-key` *(only when the DB is local SQLite; with a real DB and no value set, access is closed)* | **SDK** keys (embedded in the web app): submit sessions, rhythm enrollment, scoring. Multiple keys separated by commas |
| `NHIP_OPS_KEYS` | *(empty = closed)* | **Ops** keys: view the session list, set labels |
| `NHIP_ML_KEYS` | *(empty = closed)* | **ML** keys: `/v1/export` |
| `NHIP_CORS_ORIGINS` | `*` | The deployed instance uses `*`. A real deployment should name its exact domains |
| `RESEND_API_KEY`, `NHIP_MAIL_FROM` | *(empty = no email)* | Unlock code mail through Resend. Unset: nothing is sent and the code goes to the server log (dev only) |
| `NHIP_THRESHOLD_A` | `0.35` | risk < A → `allow` (0.25 until 30/11; the MoMo deck quotes E29 at 0.25) |
| `NHIP_THRESHOLD_B` | `0.55` | risk > B → `hold`; between A and B → `step_up` |
| `NHIP_GATES` | `on` | Human < 0.5 or owner match < 0.5 on its own turns an `allow` into a `step_up`, never a `hold`. `off` = the weighted sum alone. Measured in the "Two gates" table of [E29](../research/results/e29_cv_end_to_end.md); `/health` reports `gates` |
| `NHIP_HUMAN_MODEL`, `NHIP_OWNER_MODEL` | `on` | `off` falls back to the rules, which are far weaker. `NHIP_MODEL_DIR` points to other model files |
| `NHIP_POP_PRIOR` | `on` | `off` drops the population prior on the timing features |
| `NHIP_OWNER_MAP` | `legacy` | `platt` is experimental: thresholds must be tuned again first ([E24](../research/results/e24_platt_map.md)) |
| `NHIP_REPLAY_THRESHOLD` | `0.07` | Distance under which a session counts as a replay ([E5b](../research/results/e5b_replay_real.md)) |
| `NHIP_TYPING_MAX_DIST` | `1.40` | Cut-off of the copied sentence ([E34](../research/results/e34_typing_threshold.md)) |
| `NHIP_CHALLENGE_SECRET` | `dev-only-secret` | Signs the challenge tokens. **Set it on any public instance** |
| `NHIP_ADMIN_EMAILS` | empty: nobody | Accounts that may open the hidden stage page `#/finale`. Sign the address up before you set this: sign-up does not verify the email |

Every response has an `X-Process-Time-Ms` header (processing latency, used for slide figures). Measured locally: ~6 ms per scoring call.

## Endpoints

All `/v1/*` endpoints need an `X-API-Key` header with the role listed in the *Access* column. Wrong key → 401; valid key with the wrong role → 403. The SDK key is embedded in the web app, so it **cannot** open the dashboard or export.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | open | Liveness, whether the learned models are loaded, whether the two gates are on |
| POST | `/v1/sessions` | SDK | Submit an interaction session → `{session_id, n_features}` |
| POST | `/v1/users/{user_id}/enroll` | SDK | Body `{session_id}`. Marks an enrollment entry; after 3 entries the template exists and **enrollment is locked** (extra entries → 409). `keep_open: true` accepts up to 10 entries until `/enroll/finish` |
| GET | `/v1/users/{user_id}` | SDK | Number of enrolled entries, whether the template is ready, number of updates |
| POST | `/v1/sessions/{id}/score` | SDK | Body `{recipient_is_new, amount}` → score + action + reasons. For app accounts a `hold` locks transfers and the response has `locked: true`; 409 until the PIN was verified, 423 while locked |
| POST | `/v1/accounts/signup`, `/v1/accounts/login` | SDK | Phone app account (email + password, scrypt). Returns the user id, enrolment status, `pin_locked`, `typing_enrolled`, `has_typing` |
| POST | `/v1/users/{user_id}/enroll/finish` | SDK | Closes open enrolment (needs 3 entries, the app asks for 5 to 10); each entry must have the same PIN as the first (`400 pin_mismatch`) |
| POST | `/v1/users/{user_id}/pin/verify` | SDK | Body `{session_id}`. Checks the transfer PIN; 5 wrong in a row lock transfers and email a code |
| POST | `/v1/users/{user_id}/pin/otp/resend`, `/pin/unlock` | SDK | Resend the unlock code (once per 60 s) or unlock with it (valid 5 min, 5 tries per code); `reset_pin: true` also clears the PIN and its rhythm for a new set-up (required after 5 wrong PINs) |
| POST | `/v1/users/{user_id}/simulate/bot` | SDK | Try it demo: a bot that knows the account's PIN types it like a script on the owner's keypad layout (20,000,000 VND, new recipient); scored by the live models, nothing locked, emailed or learned (`raw.simulated = "bot"`) |
| GET | `/v1/challenge?lang=en` | SDK | A sentence to copy, with a signed single-use token (Vietnamese without `lang`) |
| POST | `/v1/users/{user_id}/typing/enroll`, `/typing/verify` | SDK | Copy 3 sentences from `/v1/challenge` (typing profile, timing only); at a scored `step_up`, copy one new sentence and compare the rhythm; one miss locks transfers |
| GET | `/v1/export?participant_id=&limit=500&offset=0` | ML | Exports sessions that have `meta` (raw data + features + data-collection labels), oldest first, **paginated**: each page has at most `limit` (≤ 2000) sessions and ~3 MB; if more data remains, the `X-Next-Offset` header gives the offset of the next page |
| GET | `/v1/sessions?flagged=true&limit=50` | ops | Latest `step_up`/`hold` sessions (omit `flagged` = all scored sessions) |
| POST | `/v1/sessions/{id}/label` | ops | Body `{label: "fraud" \| "legit"}` |

### Calls in order

```
Set-up, 3 to 10 times:  POST /v1/sessions  ->  POST /v1/users/{uid}/enroll
Each scored entry:      POST /v1/sessions  ->  POST /v1/sessions/{sid}/score  ->  show action + explanation_vi
```

`user_id` is a plain id. App accounts (`/v1/accounts/*`) add the PIN check, the copied sentence and the lock on top.

### Session the SDK sends (data contract)

Only timing (ms, counted from entering the screen) and coordinates (px), **no PIN content** other than the key label, which is needed to know the key center. A full example is available in Swagger.

```json
{
  "user_id": "demo_user",            // letters, digits, _ . -  (≤ 64 characters)
  "device_id": "demo_phone",
  "pin_taps": [                       // ≤ 12; taken from Pointer Events on the custom-drawn PIN keypad
    {"key": "1", "t_down": 0, "t_up": 95, "x": 66, "y": 395, "w": 40, "h": 40,
     "key_cx": 60, "key_cy": 400, "key_w": 100, "key_h": 70}
  ],
  "swipes": [ {"points": [{"t": 0, "x": 200, "y": 600}, {"t": 40, "x": 230, "y": 470}]} ],
  "screens": [ {"name": "transfer", "t_enter": 0, "t_first_touch": 1200} ]
}
```

- `w`, `h` = `PointerEvent.width/height`; `key_cx/cy/w/h` = key center and size (`getBoundingClientRect`).
- Do not send `pressure`. Do not rely on `isTrusted`.
- Limits: ≤ 30 swipes per session, ≤ 200 points per swipe (~3 seconds at 60 Hz); longer ones are truncated by the SDK.
- **During data collection** add `"meta": {"participant_id": "p07", "sitting": 1, "role": "genuine", "note": "..."}`. `sitting` = which collection round it is (1 enrollment, 2+ testing); `role` = `genuine`, `impostor` (knows the PIN, tries to tap like the owner) or `bot` (with `tactic` 1–4, sent by the [simulator](../attacker/README.md)). Impersonation entries: `user_id` is the owner's account, `participant_id` is the person tapping.
- The server rejects (422): `t_up < t_down`, NaN/negative numbers, `user_id` with unusual characters, too many events.

**Input fields other than the PIN (`fields`, optional):** amount, recipient, note. Only **timing, event type and character count** are sent, not the content.

```json
"fields": [
  {"name": "amount",    "events": [{"t": 4100, "kind": "key", "n": 1, "cls": "digit"}, {"t": 4290, "kind": "key", "n": 1, "cls": "digit"}]},
  {"name": "recipient", "events": [{"t": 2200, "kind": "paste", "n": 10}]},
  {"name": "note",      "events": [{"t": 6100, "kind": "key", "n": 1, "cls": "letter"}, {"t": 6350, "kind": "delete", "n": 1}]}
]
```

- `name`: `amount | recipient | note | name`. `kind`: `key` (typed character), `paste`, `delete`, `set_text` (text changed **without key events**, e.g. Accessibility `ACTION_SET_TEXT`; only a native SDK can detect it).
- A web page can only emit `key`, `paste` and `delete`; seeing `set_text` needs a native SDK.
- Baseline rule: `set_text` in the **amount** field is treated as a machine (`text_set_without_keys`, order held); in other fields it only lowers the score slightly, because autofill/contacts can also set text without keys. Thresholds are **not yet verified on real devices** (R9).
- Typing rhythm inside a field (≥ 4 keys) becomes the owner-recognition features `fld_<field>_gap_mean/std`; for them to be in the template, the enrollment entries must also type in those fields.

### Scoring response

```json
{
  "session_id": "s_8f21a0c3d4e5",
  "human_score": 0.97,
  "owner_match": 0.12,
  "risk": "medium",
  "risk_score": 0.47,
  "action": "step_up",
  "reasons": ["pin_rhythm_slower_40pct", "tap_offset_left", "new_recipient"],
  "explanation_vi": "Thao tác giống người thật nhưng không khớp thói quen của chủ tài khoản (nhịp PIN chậm hơn 40%, chạm lệch trái). Giao dịch: người nhận mới. Đề nghị xác thực khuôn mặt trước khi chuyển."
}
```

The `explanation_vi` string is product text shown to wallet users (in English: "The interaction looks like a real person but does not match the account owner's habits (PIN rhythm 40% slower, taps offset to the left). Transaction: new recipient. Face verification recommended before transferring.").

`owner_match = null` when the user has not enrolled the 3 entries yet (reason `not_enrolled`). If enrolled but the session lacks PIN rhythm (no PIN tapped, or the PIN is shorter than at enrollment) → `owner_match = 0`, reason `missing_pin_evidence`, never `allow`.

## Scoring core (`app/scoring/`)

| File | Role |
|---|---|
| `features.py`, `bot_features.py` | Session to features: hold, gap, total time, offset from the key centre, swipes, text-field timing |
| `human.py`, `human_model.py` | Person or machine: rules, then a LightGBM model; the lower score wins |
| `replay.py` | Distance to the account's earlier sessions; a near copy is held |
| `owner.py`, `owner_model.py` | Owner or stranger: a habit profile (mean and spread, scaled Manhattan distance, spread shrunk towards the population), then a LightGBM model when the PIN has all 6 keys |
| `fusion.py` | `0.40·(1−human) + 0.35·(1−owner) + 0.15·new_recipient + 0.10·amount_anomaly`, thresholds A and B, the two gates; human < 0.3 is always a `hold` |
| `explain.py` | Up to 3 reasons and a Vietnamese sentence, from a template. No language model |
| `typing_rhythm.py` | Rhythm of a copied sentence against a profile of 3 sentences |
| `challenge.py`, `vi_ime.py` | Sentences with a signed, single-use token; Telex and VNI analysis |
| `lgbm_text.py` | Reads the LightGBM text models in pure Python, so the service needs neither LightGBM nor NumPy |

**The profile learns slowly.** It moves (rate 0.1) only after the first score of a session is `allow`, the session is not a set-up entry, and both scores are at least 0.8. It may not drift more than 1 sd from the set-up; past a mean drift of 0.5 sd it freezes.

The models in `app/models/` and `population_prior.json` derive from the StrokePIN dataset and are **CC BY-NC-SA 4.0**, not MIT: see [`../THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).

## Tests

`uv run pytest -q` covers access by role, validation, the full flow (set-up, owner, stranger, bot, unusual amount), replay, the drift cap, the two gates, the challenge tokens, Vietnamese input, the locks and the PIN reset, and the equality of the pure-Python model reader with LightGBM. The people in the tests are synthetic: pass rates on them are not results. Measured figures are in [`../research/EXPERIMENTS.md`](../research/EXPERIMENTS.md).
