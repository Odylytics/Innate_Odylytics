# Innate AI teller: MVP for round 2

Built 24/12/2026, ahead of round 2. **Runs in mock mode today: no VNPT service has been called, because we have no keys.** The page shows the mode of each service. Demo money only. Separate from the live Innate API and its database.

## Run
```bash
cd contests/vnpt-ai-hackathon/mvp && TELLER_STAFF_KEY=choose-one PYTHONPATH=../../../backend uv run uvicorn teller.app:app --port 8100
```
```bash
cd contests/vnpt-ai-hackathon/mvp && uv run pytest -q
```
```bash
cd contests/vnpt-ai-hackathon/mvp && uv run python eval/run_assistant.py
```
The flow (door, vault) is in [`../../../docs/product/flow.md`](../../../docs/product/flow.md). Open http://localhost:8100: customer on the left, staff on the right. Phone cameras need HTTPS when not on localhost.

<img src="../../../docs/images/architecture.png" alt="The wallet app sends touch timing and context to the Innate core, which scores, applies the friction budget, picks one check and calls the VNPT AI services. The bank decides, fraud officers work through the cases, and their labels recalibrate the models" width="100%">

The VNPT services on the right are simulated for now, and vnSocial is not built.

## What is real, what is not
| Part | State |
|---|---|
| Rhythm scoring (human/machine, owner/other, replay) | Real: imports `backend/app/scoring`, unchanged |
| Friction budget | Real method. `budget_table.json` is calibrated on StrokePIN owners and derives from CC BY-NC-SA 4.0 data, temporary. Phone-browser rhythm differs from that data, so expect the interrupted share to be off until recalibrated |
| The door: sign-in after three failed face scans | Real scoring of the PIN entry: in, a self-chosen question, or stopped. The face scans are simulated on the page, and the server takes the app's word for them, a match included |
| The self-chosen question | Real check of the answer (salted hash) and real scoring of the rhythm (`typing_rhythm`, the E34 method) against the three answers given at set-up. NOT measured: the cut is borrowed from English copied sentences (Aalto). SmartBot would only present the question, the page does it today |
| The copied sentence | The fall-back when the answer leaves doubt: same scoring, same three answers as the profile, same uncalibrated cut. The server picks the sentence |
| The vault: transfer | No PIN. The score of the session (30 minutes) plus the context picks OTP, eKYC, questions or a hold. The OTP is simulated and shown on the page |
| Cause routing, case file, verdicts, audit log | Real code. The coaching rule (flagged recipient, or new + high value + call or long pause) is a guess, never measured |
| Signals: call, remote control, flagged recipient | Switches on the demo page. A bank app or SIMO would send them |
| eKYC | Client written from copied documents, tested against fake answers only. Mock: the result is picked by hand |
| SmartBot | Same. Mock: free text is mapped by keywords, the officer assistant shows the document itself |
| SmartVoice | Request body UNVERIFIED. Mock: the browser's voice |
| Procedures `kb/`, dialogue `script.json` | Written by the team as samples. Not from any bank |

## Files
- `teller/vnpt.py` VNPT clients · `router.py` score + cause · `budget.py` threshold per group · `dialogue.py` + `script.json` questions, also the list for the door · `assistant.py` officer assistant · `store.py` SQLite + audit chain · `app.py` API · `static/index.html` screens
- `eval/` assistant questions and scorer, role-play plan and scorer · `make_budget_table.py` recalibrates from a score dump

## Rules kept in code (each has a test)
- An outage or a missing field is never a pass: a suspected transfer waits for staff.
- "Once suspected" stays until a live face or staff clears it; a new PIN sign-in does not. At the question, answer and rhythm both right: in; one of the two: a sentence to copy; neither: staff. A wrong rhythm on the copied sentence goes to staff at once; an unreadable copy earns one new sentence.
- At the question and at the sentence the customer can ask for a person. It counts like a failed check: staff take over.
- A new PIN after a live face starts the whole template again: PIN entries and answers.
- One answer per sign-in, and a new sign-in repeats the same question until it is answered. The reply never says which part was off.
- Failed face scans at sign-in are not evidence against the customer; only the PIN entry is scored.
- The right face does not end the check when there are signs of coaching.
- SmartBot can only pick from the listed answers. Two unreadable answers go to staff. An answer that cites an unknown source is dropped.
- The customer's phone never receives scores or the suspected cause. Free text is not stored, only the matched option.
- Raw touches, the PIN and the answers are not stored: only features and salted hashes.

## Assistant result (24/12, mock mode)
Test set: 40 questions with an answer, 10 without. Right source **34/40 (85%)**, correctly refused **10/10**. The target is 90%, so it is **not met yet**; the misses are mostly synonyms ("quên PIN" against "đặt lại mã PIN"). The team wrote both the questions and the documents, and the cutoff was set on the separate dev file after one earlier look at the test result. Do not tune on the test file; have someone else write new questions.

## When keys arrive
1. Copy `.env.example` to `.env`, fill it, run `set -a; . ./.env; set +a` in the same shell, restart. Check the badges turn to "đang bật".
2. eKYC: one volunteer, three photos (self, other person, photo of a screen). If `compare-general` fails, switch to `compare` (see `../notes/api-research.md`).
3. SmartBot: turn on advanced knowledge in the bot settings, then rerun `eval/run_assistant.py`.
4. SmartVoice: compare the request body with the organizers' document first.

## Known limits
- One process, one lock: requests run one at a time, eKYC calls included. Fine for a demo, not for a load test.
- Rhythm cannot see someone who takes the phone after the owner has signed in, nor malware that acts after sign-in.
- No login for customers: a random id is the only key. No rate limits. Do not put it on the open internet as is.
- Answers are short, so whoever has the database file could guess them from the hashes. The question list is fixed.
- Enrolment photos sit unencrypted in the SQLite file. Delete the file after each session with volunteers.
- The audit chain shows edited rows, but not rows cut off the end.
