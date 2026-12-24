# Notes for work on the backend

Endpoints, environment variables and data contract: [`README.md`](README.md). Limits: [`../docs/product/known-limits.md`](../docs/product/known-limits.md). Do not deploy `nhip-api` unless asked.

## Scoring core (`app/scoring/`)
- **Pure Python at run time.** Vercel has no libgomp, so `lgbm_text.py` reads the LightGBM text models itself (equal within 1e-9, `tests/test_lgbm_text.py`). `lightgbm` is a dev dependency only; never import it, numpy or torch in `app/`. If the models fail to load the API silently falls back to rules, which are far weaker: check `/health` (`models`) with `scripts/check_online.py`.
- **Order:** `features` → `human` (rules) and `human_model` → `replay` → `owner` and `owner_model` → `fusion` → `explain`. Models are preloaded when `main.py` is imported.
- **Decision** (`fusion.decide`): hold if human < 0.3 or risk > B; `step_up` if risk ≥ A; with the gates on, human < 0.5 or owner < 0.5 turns an allow into a `step_up`, never a hold.
- **Owner features:** no contact size (a device cue, E37), no swipes (E19: no owner signal), no `vi_*` (no real Vietnamese data), no pressure, no `isTrusted`, no motion (E23: identifies the phone).
- `population_prior.json` shrinks the spread of *timing* features only (nu 5); shrinking the offsets hurts (E10).
- `NHIP_OWNER_MAP=platt` stays off: it breaks new-recipient decisions and the 0.8 update gate until A, B and `UPDATE_MIN_OWNER` are tuned again (`research/results/e24_platt_map.md`).
- The profile updates only after a confident allow with a correct PIN, with the drift cap; past 0.5 sd it freezes (`tpl["frozen"]`, E7).
- Text fields carry time, kind and character count, never content. `set_text` on `amount` is treated as a machine; browsers cannot emit it.
- Challenge tokens are signed and single-use (`challenge_nonces`). A tone-mark key arrives as `key` with n = 0.
- `app/models/` and `population_prior.json` derive from StrokePIN: CC BY-NC-SA 4.0, temporary until we have our own data. `research/experiments/train_human_model.py` needs `--out` or `--overwrite` with `--export`, so it cannot replace them by accident.

## App accounts and the lock
- Only accounts created on *Try it* are gated and can be locked; plain API users never are. One lock (`pin_guard`), three causes: `pin`, `hold`, `phrase`. Rules: [`../docs/product/phone-app-flow.md`](../docs/product/phone-app-flow.md).
- `POST /simulate/bot` scores a bot with the live models but locks, emails and learns nothing.
- **Hidden stage page** `#/finale` (10/12): opens only for accounts in `NHIP_ADMIN_EMAILS`. Its outcomes are **scripted** (first transfer allow, later ones `step_up`, the bot hold; `ScoreContext.script`). Admin accounts are never locked. `#/finale?reset=1` restarts it. Not a measured result.

## Tests
Run from `backend/`, not from the repository root: `test_sdk_key_has_no_public_default_outside_local` depends on the import path. `tests/synth.py` and `synth_vi.py` make fake people; results on them never go into a document as evidence.
