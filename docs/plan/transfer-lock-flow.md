# Phone app flow: set-up, step-up typing check, transfer lock

The flow of the phone app (`#/try`). The wallet demo (`#/demo`) is static and does not use it. Innate only recommends `allow | step_up | hold`; **locking is the wallet's own policy acting on that answer.**

## The user's path

```
Sign up (email + password)
  -> Set-up: type a 6-digit PIN 5 to 10 times (every entry must match the first one)
  -> Copy 3 short sentences shown by the server (letter by letter): their typing rhythm is the profile
  -> Send money: pick recipient and amount, type the PIN once
        wrong PIN x5 ............................ LOCK (code emailed)
        PIN right -> Innate scores the session
             allow ............................... sent
             step_up -> copy a new sentence; Innate compares the rhythm with the profile
                  (since 01/12 also when the human or owner score alone is under 50%)
                  match .......................... sent
                  no match -> copy a second sentence
                       match ..................... sent
                       no match .................. LOCK (code emailed)
                  (a sentence typed wrong is just typed again; it is not a try)
             hold ................................ LOCK (code emailed)
  LOCK -> enter the 6-digit code from the email
        locked by wrong PINs ..... the code resets the PIN: set up a new PIN (5-10 entries, new rhythm), then send money
        locked by hold / typing .. the code unlocks (same PIN); "Forgot your PIN?" resets it the same way
```

One lock, three causes. The lock screen and the email say which one happened.

| Cause (`reason`) | Trigger | Where |
|---|---|---|
| `pin` | 5 wrong PINs in a row | `POST /v1/users/{id}/pin/verify` |
| `hold` | `/score` returns `hold` for an app account | `POST /v1/sessions/{id}/score` (response has `locked: true`) |
| `phrase` | 2 sentences typed unlike the profile at one `step_up` | `POST /v1/users/{id}/typing/verify` |

## Rules

- **Set-up PIN:** the server rejects an entry whose PIN differs from the first one (`400 pin_mismatch`), also after the app was closed half-way.
- **Sentences (30/11):** from `GET /v1/challenge` (fixed Vietnamese list, signed single-use token). The typed text must match the shown sentence once tone marks, case and punctuation are ignored, with a few typos allowed (`400 text_mismatch`, not a try); at least 15 key events (`400 too_few_keys`: keyboard suggestions or paste give no rhythm). Set-up: `POST /v1/users/{id}/typing/enroll` x3. Stored: table `phrase_typing`, events `{t, kind, n}` only, never the text.
- **Rhythm check:** E13 method (six statistics of the log inter-key interval, scaled Manhattan to the 3-sentence profile), `backend/app/scoring/typing_rhythm.py`. Sentences are English (`GET /v1/challenge?lang=en`, E34 branch) to match the data the threshold is calibrated on. Threshold `NHIP_TYPING_MAX_DIST` = 1.4 from **E34** (Aalto, 1000 people, the backend functions): with 2 tries the owner is locked 2% [1, 3] and a PIN-knowing impostor gets through 44% [43, 46] (old 2.0: 0.2% and 64%). Enrol and verify came from one sitting, so real owners will miss more; no Vietnamese data. A weak signal, hence 2 tries.
- **Typing check** (`POST /v1/users/{id}/typing/verify`) only works for a scored `step_up` session of that account (409 otherwise), so a correct PIN always comes first. Misses are counted per step-up session.
- **Unlock code:** 6 digits, valid 5 minutes, 5 wrong codes per code, resend every 60 s. Unlocking resets the PIN counter; a new step-up starts with 2 tries again.
- **Forgotten PIN (01/12):** `POST /pin/unlock` with `reset_pin: true`. Required when the lock came from 5 wrong PINs (`428 pin_reset_required` otherwise, checked before the code so no try is used); optional for a hold or typing lock. A right code then marks the old set-up entries `superseded_by_pin_reset` (kept, no longer counted), clears the rhythm template and deletes the `pin_guard` row; the app runs the PIN set-up again and the new PIN hash comes from its first entry. The typing profile (3 sentences) stays. Account status has `pin_reset_required`.
- **Who is locked:** app accounts only (`accounts` rows). Plain API users are never locked.
- **Enrolment lock is a different thing:** after set-up the rhythm template is closed to new entries.

## Why these numbers

Design basis (read from secondary sources, not checked against the original texts):

- SBV Circular 50/2024/TT-NHNN (in force 1 Jan 2025): lock a PIN or password after consecutive wrong entries (the sources say at most 10), tell the customer, unlock only after identity checks; transaction OTP valid 2 to 5 minutes.
- NIST SP 800-63B: limit consecutive failures; the ceiling is an upper bound, wallets may set less.
- Risk-based step-up: ask for more only when the risk is high, scale the challenge to the action, keep the reasons.

## Known gaps

- The owner gets locked on a false `hold`: E29 measures about 1% of owner transfers (3% to a new recipient).
- The unlock code goes by email only, the weakest part of the recovery path.
- Anyone with the public SDK key who knows a PIN can lock that account (the code goes to the owner).
- The typing profile cannot be redone after set-up; the PIN and its rhythm can be reset only through the emailed code after a lock (01/12), there is no voluntary re-enrollment. Accounts set up before 30/11 with a personal sentence must copy the 3 sentences at their next visit; the old sentence is no longer used.
- The typing threshold is not calibrated: owners may be asked twice or locked more often than the numbers above suggest.
- Real emails need `RESEND_API_KEY` and a verified odylytics.com domain in Resend; without them the code only appears in the server log.

Code: `backend/app/main.py` (`_lock`, `_issue_otp`, `pin_verify`, `typing_*`, `score_session`), `backend/app/scoring/typing_rhythm.py`, `backend/app/db.py` (`PinGuard`, `PhraseTyping`), `backend/app/mailer.py`, `web/src/Try.tsx`. Tests: `backend/tests/test_pin_lock.py`.
