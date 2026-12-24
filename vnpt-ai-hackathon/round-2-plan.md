# Round-2 plan (29/12/2026 to 02/01/2027)

> Draft 24/12/2026 for the team to change. Only 5 days separate the Top 20 announcement and the round-2 deadline.

## Before 26/12: round 1
- [ ] Team reviews the proposal, then registers and submits. The organizers give the date 26/12 but no hour: submit on the 25th.
- [ ] Email vnptai@vnpt.vn the questions listed in `api-research.md`.

## 27-28/12: work that needs no result
- [ ] Email the StrokePIN authors (draft below).
- [ ] Book interviews and volunteers (`field-kit.md`).
- [ ] Someone outside the coding team writes 50 new assistant questions.
- [ ] Build the static-warning screen for the role-play test.

## If in the Top 20
| Day | Must finish | Drop first if late |
|---|---|---|
| 29/12 | Keys in `.env`; eKYC works with 3 real photos | SmartVoice |
| 30/12 | SmartBot maps answers and runs the assistant; first interviews | Investment and "friend" scripts |
| 31/12 | Volunteers: rhythm day 1 (PIN AND copied sentence, swapped people on the same phone, so the two steps are measured together), role-play | Second role-play group |
| 01/01 | Rhythm day 2 on the same phone, recalibrate the budget, run the scorers | Extra charts |
| 02/01 | Description (Vietnamese + English), demo check, submit before noon | Video |

## Recommended cut in scope
The proposal promises 10-15 participants and the fake-police script (it was 30 and three until 24/12). With 5 days including New Year, 10-15 people and the fake-police script is the realistic plan; report it as a first test with intervals.

## How the work maps to the round-2 score
| Criterion | Points | Ready | Missing |
|---|---|---|---|
| AI capability | 25 | Own models, budget, clients for three VNPT services | Real VNPT calls, measured quality |
| MVP completeness | 30 | The door (PIN score, copied sentence) and the vault (OTP, eKYC, questions, hold), staff desk, unlock by face, tests | A public address with login and rate limits, real phone check |
| Deployment and scale | 20 | Fast scoring core, outage rules | Load test, Postgres instead of SQLite, job queue for eKYC |
| Go-to-market | 25 | Market estimate in the proposal | Every interview |

## Draft email to the StrokePIN authors (not sent)
> Subject: Permission to use StrokePIN in a hackathon prototype
>
> Dear authors, we are Odylytics, a team in Vietnam. We use StrokePIN (CC BY-NC-SA 4.0) to train and test a small owner-verification model for a prototype in the VNPT AI Hackathon 2026, a competition with prize money. The prototype is not sold. May we use models trained on StrokePIN in the competition demo, with full attribution? If a bank later pilots the product, we will replace the model with one trained on our own consented data, or ask you for a commercial licence first. Could you tell us which use you allow? Thank you.
