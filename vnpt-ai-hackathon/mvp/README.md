# Innate AI teller: MVP for round 2

Built 24/12/2026, ahead of round 2. **Runs in mock mode today: no VNPT service has been called, because we have no keys.** The page shows the mode of each service. Demo money only. Separate from the live Innate API and its database.

## Run
```bash
cd vnpt-ai-hackathon/mvp && TELLER_STAFF_KEY=choose-one PYTHONPATH=../../backend uv run uvicorn teller.app:app --port 8100
```
```bash
cd vnpt-ai-hackathon/mvp && uv run pytest -q
```
```bash
cd vnpt-ai-hackathon/mvp && uv run python eval/run_assistant.py
```
Open http://localhost:8100: customer on the left, staff on the right. Phone cameras need HTTPS when not on localhost.

## What is real, what is not
| Part | State |
|---|---|
| Rhythm scoring (human/machine, owner/other, replay) | Real: imports `backend/app/scoring`, unchanged |
| Friction budget | Real method. `budget_table.json` is calibrated on StrokePIN owners and derives from CC BY-NC-SA 4.0 data, temporary. Phone-browser rhythm differs from that data, so expect the interrupted share to be off until recalibrated |
| Sign-in after three failed face scans | Real scoring of the PIN entry (`POST /api/customers/{id}/signin`): full access, view only, or stopped. A view-only customer needs a live face or staff before any transfer; a new sign-in does not lift it. The three scans are simulated on the page, and the server takes the app's word for them |
| Cause routing, case file, verdicts, audit log | Real code. The coaching rule (flagged recipient, or new + high value + call or long pause) is a guess, never measured |
| Signals: call, screen sharing, flagged recipient | Switches on the demo page. A bank app or SIMO would send them |
| eKYC | Client written from copied documents, tested against fake answers only. Mock: the result is picked by hand |
| SmartBot | Same. Mock: free text is mapped by keywords, the officer assistant shows the document itself |
| SmartVoice | Request body UNVERIFIED. Mock: the browser's voice |
| Procedures `kb/`, dialogue `script.json` | Written by the team as samples. Not from any bank |

## Files
- `teller/vnpt.py` VNPT clients · `router.py` score + cause · `budget.py` threshold per group · `dialogue.py` + `script.json` questions · `assistant.py` officer assistant · `store.py` SQLite + audit chain · `app.py` API · `static/index.html` screens
- `eval/` assistant questions and scorer, role-play plan and scorer · `make_budget_table.py` recalibrates from a score dump

## Rules kept in code (each has a test)
- An outage or a missing field is never a pass. High value then waits for staff; ordinary goes back to the bank's own check.
- Failed face scans at sign-in are not evidence against the customer; only the PIN entry is scored.
- The right face does not end the check when there are signs of coaching.
- SmartBot can only pick from the listed answers. Two unreadable answers go to staff. An answer that cites an unknown source is dropped.
- The customer's phone never receives scores or the suspected cause. Free text is not stored, only the matched option.
- Raw touches and the PIN are not stored: only features and a PIN hash.

## Assistant result (24/12, mock mode)
Test set: 40 questions with an answer, 10 without. Right source **34/40 (85%)**, correctly refused **10/10**. The target is 90%, so it is **not met yet**; the misses are mostly synonyms ("quên PIN" against "đặt lại mã PIN"). The team wrote both the questions and the documents, and the cutoff was set on the separate dev file after one earlier look at the test result. Do not tune on the test file; have someone else write new questions.

## When keys arrive
1. Copy `.env.example` to `.env`, fill it, run `set -a; . ./.env; set +a` in the same shell, restart. Check the badges turn to "đang bật".
2. eKYC: one volunteer, three photos (self, other person, photo of a screen). If `compare-general` fails, switch to `compare` (see `../api-research.md`).
3. SmartBot: turn on advanced knowledge in the bot settings, then rerun `eval/run_assistant.py`.
4. SmartVoice: compare the request body with the organizers' document first.

## Known limits
- One process, one lock: requests run one at a time, eKYC calls included. Fine for a demo, not for a load test.
- No login for customers: a random id is the only key. No rate limits. Do not put it on the open internet as is.
- Enrolment photos sit unencrypted in the SQLite file. Delete the file after each session with volunteers.
- The audit chain shows edited rows, but not rows cut off the end.
