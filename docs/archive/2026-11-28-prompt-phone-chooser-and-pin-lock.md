# Prompt: phone entry chooser + transfer PIN check with 5-try lock and email OTP

> **Archived.** A work order of 28/11/2026, already carried out. The result is described in [`../product/phone-app-flow.md`](../product/phone-app-flow.md). Not instructions for anyone today.

Paste everything below the line into a fresh Claude Code session at the repo root.

---

Read `CLAUDE.md` first and follow it (English code/docs, Vietnamese user copy via `tx(en, vi)`, design rules). Work on a new branch `feat/phone-chooser-pin-lock` from `main`. Do not deploy, do not push, do not touch `docs/submission/slides/` or `research/deep-model/`.

## Goal
Two changes to the phone app on the website (`web/`) and the API (`backend/`).

### 1. Phone entry chooser
Today `phoneFirstEntry()` in `web/src/device.ts` sends a phone that opens the bare site address straight to `#/collect`.
Change it: on a phone, the bare address shows a small full-screen chooser with two big buttons:
1. **Explore Innate** ("Tìm hiểu Innate và xem demo") → `#/` (the same landing page a laptop sees).
2. **Join data collection** ("Tham gia thu dữ liệu": sign in / create account) → `#/collect`.

- Make the chooser its own route (e.g. `#/start`), so `phoneFirstEntry()` only redirects `''`/`#` to it on a phone. Explicit routes (`#/`, `#/demo`, `#/collect`, `#/ops` ...) still open directly, as now.
- Light style that matches `web/src/collect.css` (the `cl-*` classes), the `AppIcon`, and the VI/EN switch. Mount it before the site, the same way `App.tsx` does for `#/collect`. Default language Vietnamese, like `#/collect`.
- On a laptop nothing changes (bare address = landing page).

### 2. Transfer PIN is checked; 5 wrong tries lock it; unlock with an email OTP
Today the transfer screen (`Transfer` in `web/src/Collect.tsx`) never checks the PIN: any 6 digits get scored. The PIN the volunteer made during rhythm set-up is only kept as `pin_taps[].key` in the enrollment sessions.

Wanted flow on the transfer PIN screen:
- **Correct PIN** → the session is scored by Innate as today (`/v1/score`) and the result screen shows allow / step_up / hold.
- **Wrong PIN** → error "Sai mã PIN. Còn N lần thử." (`Wrong PIN. N tries left.`), keypad cleared, type again. The wrong attempt's touch session IS stored for research, marked as a wrong-PIN attempt, but NOT scored (no allow/step_up/hold returned or shown).
- **5 wrong in a row** → the PIN is locked. The screen says the account is temporarily locked and a 6-digit code was sent to the account email; it shows a code field and "Gửi lại mã" (resend). Correct code → unlock, counter back to 0, back to the transfer form. A correct PIN resets the counter.
- The lock lives on the SERVER (per account), so signing out, reloading or another phone does not reset it. The client is never trusted to count.

Backend (FastAPI, `backend/app/main.py`, `db.py`, `schemas.py`):
- **Store the PIN as a hash, never in plain text in a new column**, the same scrypt helper as the password (`_hash_pw` / `_check_pw`). Set it when enrollment finishes (the digits come from the enrollment sessions' `pin_taps[].key`, all entries agree because the client already enforces it). For accounts that were enrolled before this change, backfill it lazily from their enrollment sessions on first use.
- **Use a NEW table, not new columns on `accounts`**: `Base.metadata.create_all` (lifespan in `main.py`) creates new tables on the live Neon DB but does NOT add columns to existing ones. E.g. table `pin_guard`: `user_id` (PK, FK users), `pin_hash`, `failed` (int), `locked_at` (nullable), `otp_hash` (nullable), `otp_expires_at`, `otp_tries` (int), `otp_sent_at`.
- **PIN check endpoint** (SDK key, tag `sdk`), e.g. `POST /v1/users/{user_id}/pin/verify` with `{session_id}`: reads the digits from that session's `pin_taps[].key` (the session must belong to the user), compares with the hash, updates the counter, returns `{ok, tries_left, locked}`. When locked it returns 423 without checking. The 5th failure locks and sends the OTP. Mark the session as a wrong-PIN attempt (e.g. a field in the session's stored meta/features that `/v1/export` returns) so research can split them out.
- **`/v1/score` must refuse a session whose PIN was not verified OK** (409) and refuse while locked (423), so the client cannot skip the check.
- **OTP**: 6 random digits (`secrets`), stored only as a hash, valid 10 minutes, max 5 wrong codes per OTP (then a new one must be sent), resend at most once per 60 s. Endpoints e.g. `POST /v1/users/{user_id}/pin/otp/resend` and `POST /v1/users/{user_id}/pin/unlock` `{code}`. Error messages must not reveal whether an email exists.
- **Email via Resend** (`https://api.resend.com/emails`, plain `httpx`/`urllib` POST, no new SDK unless it is already a dependency). Env vars: `RESEND_API_KEY`, `NHIP_MAIL_FROM` (e.g. `Innate <no-reply@odylytics.com>`; the domain must be verified in Resend, the team does that). If `RESEND_API_KEY` is unset (local dev, tests): do not send, log the code to the server log, and say so in the log line. Email body Vietnamese + English, short, no links.
- Keep the existing password login exactly as it is (no lock on the password).

Frontend (`web/src/Collect.tsx`, `web/src/api.ts`):
- `Transfer.onEntry`: create the session (as now) → call PIN verify → ok: call score as now; wrong: show the tries-left message; locked: switch to the OTP screen. `PinPad` already passes the digits to `onEntry`.
- New small OTP screen in the same `cl-*` style: code input (`inputMode="numeric"`, `autocomplete="one-time-code"`), unlock button, resend button with a 60 s countdown, error text for wrong/expired code.
- On app open, if the account is locked (e.g. `AccountStatus` gets a `pin_locked` flag from login), go straight to the OTP screen.
- All new user copy through `tx(en, vi)`.

## Design rules to keep (from CLAUDE.md)
- This lock is the wallet's own PIN authentication, not an Innate decision. Innate itself still only recommends `allow | step_up | hold` and never locks; write that in a code comment next to the lock and in the docs.
- `#/demo`, the guided story and the landing demos stay static (no API calls). Only `#/collect` talks to the API.
- Never log or return the PIN digits or the OTP in an API response. The PIN digits staying in `pin_taps[].key` for research is existing, consented behaviour; do not add new copies.

## Tests (must pass)
- `cd backend; uv run pytest -q`: add tests for correct PIN → score works; wrong PIN → tries_left decreases and session not scorable; 5th wrong → locked (423 on verify and score) and an OTP is "sent" (monkeypatch the mail function); wrong OTP / expired OTP / too many OTP tries; correct OTP unlocks and resets; correct PIN resets the counter; lazy PIN backfill for an account enrolled before the change; lock survives a new login.
- `npm --prefix web test` and `npm --prefix web run build` pass. Add a vitest for the device entry redirect (bare hash on a phone → `#/start`, explicit routes untouched).

## Docs to update
- `CLAUDE.md`: one bullet under Known gaps / Layout about the chooser route, the PIN lock + OTP, the new table and the Resend env vars.
- `web/README.md` (routes) and the env var list in `CLAUDE.md`.

## Check it runs
Start the API and the web with the `api-local` and `web-local-api` configs in `.claude/launch.json` (no `RESEND_API_KEY`, so the OTP shows in the API log). In the browser use the phone viewport and `#/collect?dev=1` if needed: sign up, set up the rhythm, then: correct PIN → result screen; wrong PIN 4 times → tries-left message; 5th → OTP screen; code from the log → unlocked. Also open the bare address on the phone viewport → chooser, both buttons work.

When done, report: what changed (files), test output, what you could not verify (real email delivery needs the Resend key + verified domain), and anything in this prompt you did differently and why. Do not commit until the user says so.
