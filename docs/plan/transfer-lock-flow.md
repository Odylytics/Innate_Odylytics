# Phone app flow: set-up, step-up sentence, transfer lock

The flow of the phone app (`#/collect`). The wallet demo (`#/demo`) is static and does not use it. Innate only recommends `allow | step_up | hold`; **locking is the wallet's own policy acting on that answer.**

## The user's path

```
Sign up (email + password)
  -> Set-up: type a 6-digit PIN 5 to 10 times (every entry must match the first one)
  -> Choose a personal sentence (typed twice, at least 3 words)
  -> Send money: pick recipient and amount, type the PIN once
        wrong PIN x5 ............................ LOCK (code emailed)
        PIN right -> Innate scores the session
             allow ............................... sent
             step_up -> type your sentence
                  right .......................... sent
                  wrong x3 ....................... LOCK (code emailed)
             hold ................................ LOCK (code emailed)
  LOCK -> enter the 6-digit code from the email -> transfers are open again
```

One lock, three causes. The lock screen and the email say which one happened.

| Cause (`reason`) | Trigger | Where |
|---|---|---|
| `pin` | 5 wrong PINs in a row | `POST /v1/users/{id}/pin/verify` |
| `hold` | `/score` returns `hold` for an app account | `POST /v1/sessions/{id}/score` (response has `locked: true`) |
| `phrase` | 3 wrong sentences in a row at a `step_up` | `POST /v1/users/{id}/phrase/verify` |

## Rules

- **Set-up PIN:** the server rejects an entry whose PIN differs from the first one (`400 pin_mismatch`), also after the app was closed half-way.
- **Sentence:** compared after normalizing (lowercase, no tone marks, no punctuation, single spaces), so "Tôi tên là Odylytics!" equals "toi ten la odylytics". Only a scrypt hash is stored (table `phrase_guard`). Set once (`POST /v1/users/{id}/phrase`).
- **Sentence check** only works for a scored `step_up` session of that account (409 otherwise), so a correct PIN always comes first.
- **Unlock code:** 6 digits, valid 5 minutes, 5 wrong codes per code, resend every 60 s. Unlocking resets the PIN and sentence counters.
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
- The sentence and the PIN cannot be changed after set-up.
- Real emails need `RESEND_API_KEY` and a verified odylytics.com domain in Resend; without them the code only appears in the server log.

Code: `backend/app/main.py` (`_lock`, `_issue_otp`, `pin_verify`, `phrase_*`, `score_session`), `backend/app/db.py` (`PinGuard`, `PhraseGuard`), `backend/app/mailer.py`, `web/src/Collect.tsx`. Tests: `backend/tests/test_pin_lock.py`.
