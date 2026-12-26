# The flow: one score at the door, carried to the vault

> **Document of record**, decided 24/12/2026; the self-chosen question at the door was added on 26/12/2026. The proposal handed in on 26/12 ([PDF](../../contests/vnpt-ai-hackathon/submission/round-1/Odylytics_Innate_De01-BFSI_Vong1_Proposal_EN-VI.pdf), sections 2.1 to 2.3) is the yardstick: this page may add detail to it, never contradict it. The prototype, the apps and the demo follow this page: change it first, then them.
>
> Built in the [VNPT prototype](../../contests/vnpt-ai-hackathon/mvp/README.md) (mock VNPT services) and shown by the static demo (`#/demo`). The live *Try it* app still runs the first version, where the PIN is scored at the transfer: [`phone-app-flow.md`](phone-app-flow.md). Vietnamese summary for the video team: [`video-brief.md`](../../contests/vnpt-ai-hackathon/notes/video-brief.md).

Set-up, once and with consent: the customer enters the PIN 3 to 5 times, picks 3 questions from a list and answers them ("Món bạn hay nấu cuối tuần?"), and enrols a face photo. The answers teach Innate two things: what the customer knows, and how they type.

## The door (sign-in)
Face scan matches: in, no rhythm score. After three failed scans the app asks for the PIN, and Innate scores that one entry:

| Innate sees | What happens |
|---|---|
| The owner's rhythm | In. The score stays with the session |
| Possibly someone else | SmartBot asks one of the 3 questions; Innate checks the answer and the typing rhythm (next table) |
| Clearly a machine: a replayed entry, timing no person produces, or the app reports remote control | Stopped, verified on another channel |

Weak signs of a machine count as "possibly someone else": over half of the owners who are wrongly suspected look a little like one (E36).

The answer to the self-chosen question:

| Answer | Rhythm | What happens |
|---|---|---|
| Right | The owner's | In, marked "once suspected" |
| Right | Different, or unreadable (paste, suggestions) | Unsure: one given sentence to copy |
| Wrong | The owner's | Unsure: one given sentence to copy |
| Wrong | Different or unreadable | Staff |

The copied sentence: right text and right rhythm, in, marked "once suspected"; otherwise staff. Someone close may know the answer, so the answer alone never opens the wallet. The rhythm alone opens it only when it fits a second time, on the sentence. At both steps the customer can ask for a person instead of typing.

The proposal says "if still unsure, the customer copies a given sentence". That "exactly one of the two is right" is what counts as unsure was decided while building the prototype.

## The vault (transfer)
No PIN is asked again. Innate adds the score from the door to the transfer context sent by the app:

| Innate sees | What happens |
|---|---|
| Low risk | OTP |
| Possibly someone else | VNPT eKYC, live face |
| Possibly coached | SmartBot asks 2-3 questions |
| Phone under remote control | Hold, staff call |

## Who does what
- Innate's AI only recognises WHO is touching. "Coached" is rules plus SmartBot. VNPT Money makes the final decision.

## Rules (built and tested in the prototype)
- "Once suspected" stays on the customer until a live face or staff clears it. Typing the PIN again, or a face scan on the phone, does not.
- Failing the question or the sentence cannot be retried with a new sign-in by PIN: it goes to staff. A mistyped or auto-completed sentence is not a failure, one new sentence is given.
- Asking for a person at the door counts like a failed check: staff take over. Otherwise it would be a way round the question.
- The assistant says that it is an AI, at the door and at the vault.
- One answer per sign-in. The question changes only after it has been answered: signing in again does not bring one the caller may know. The phone is never told whether the answer or the rhythm was off.
- An answer needs 15 characters, about four words, or there is no rhythm to read. Tone marks, case and punctuation do not matter; a typo does.
- Setting a new PIN after a live face collects the whole template again, answers included: a sore hand or a new phone changes the rhythm, and answers can be forgotten.
- Answers are kept only as salted hashes, with the rhythm features. They are never sent to SmartBot and never written to the log.
- The score lasts 30 minutes, as long as the session; then the customer signs in again.
- Once suspected + (new recipient or large amount): eKYC. Small transfer to a known recipient: OTP.
- Not suspected, but a large transfer to a new recipient: stricter cut at the vault (budget 25% instead of 15%, E36).
- A face sign-in has no rhythm score: the vault then uses the context only. The bank's own face check above 10 / 20 million VND stays as it is.
- eKYC down: a suspected transfer waits for staff, it never passes.

## What the numbers mean now
| Number | Meaning | Not |
|---|---|---|
| 73% (95% range 70-77%) | Strangers who know the PIN and are SUSPECTED at the PIN step, when 15% of owner entries are suspected too (E36, StrokePIN, 96 people) | "blocked": they may still pass the question or the copied sentence |
| 70% to 46% (range 41-54%) | The same share on four shared digits, 15% budget, when the owner types in another run instead of the run of the template (E40). Say it wherever 73% is discussed | a figure for another day or for six digits: neither is measured |
| 85% at 25% | Same curve, the stricter cut for a large transfer to a new recipient | a second independent test: it is the SAME score, never multiply |
| none yet | The self-chosen question: a new design, never measured | 34% / 10%: those are for the copied sentence |
| 34% / 10% | Copied sentence, one try: strangers through / owners missed (E34, Aalto, English, same sitting) | Vietnamese sentences, or people already suspected at the PIN |
| 84% fewer interruptions, old Table 4 | Dropped: it assumed the PIN is scored at every transfer | |

**The steps together (PIN, then question or sentence) have NOT been measured.** Do not multiply 73% and 34%: the same person types both.

## Design only, or not measured
- The self-chosen question as a whole: how often owners recall the exact words, how often someone close knows them, and the cut for the rhythm, borrowed from the copied sentence. The sentence is now compared with answers, not with other copied sentences.
- Threshold of the copied sentence in Vietnamese; people who have just failed a face scan; the coaching rules; age of the score inside a long session.
- Not visible to rhythm: someone who takes the phone after the owner has opened the wallet, and malware that acts after sign-in (only the app's own remote-control signal helps).
- SmartBot does not return key timings, so the box where the customer types must be Innate's.

## Still to check in the real app
Try the real VNPT Money app: three failed face scans, then a small transfer, a screenshot of every screen. The flow rests on both: the fall-back to the PIN, and whether a transfer asks for an OTP only. No public VNPT page confirms the first, and the repo holds no screenshot yet.
