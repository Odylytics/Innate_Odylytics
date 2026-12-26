# The flow: one score at the door, carried to the vault

> **Document of record**, decided 24/12/2026. The proposal, the prototype and the demo follow this page: change it first, then them.
>
> Built in the [VNPT prototype](../../contests/vnpt-ai-hackathon/mvp/README.md) (mock VNPT services) and shown by the static demo (`#/demo`). The live *Try it* app still runs the first version, where the PIN is scored at the transfer: [`phone-app-flow.md`](phone-app-flow.md). Vietnamese summary for the video team: [`video-brief.md`](../../contests/vnpt-ai-hackathon/notes/video-brief.md).

Set-up, once and with consent: the customer enters the PIN 3 to 5 times and copies 3 short sentences, so Innate learns the rhythm, and enrols a face photo.

## The door (sign-in)
Face scan matches: in, no rhythm score. After three failed scans the app asks for the PIN, and Innate scores that one entry:

| Innate sees | What happens |
|---|---|
| The owner's rhythm | In. The score stays with the session |
| Possibly someone else | SmartBot shows a sentence to copy. Right text and right rhythm: in, marked "once suspected". Otherwise: staff |
| Possibly a machine | Stopped, verified on another channel |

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

## Rules (each has a test in the prototype)
- "Once suspected" stays on the customer until a live face or staff clears it. Typing the PIN again, or a face scan on the phone, does not.
- Failing the copied sentence cannot be retried with a new sign-in by PIN: it goes to staff. A mistyped or auto-completed sentence is not a failure, one new sentence is given.
- Once suspected + (new recipient or large amount): eKYC. Small transfer to a known recipient: OTP.
- Not suspected, but a large transfer to a new recipient: stricter cut at the vault (budget 25% instead of 15%, E36).
- A face sign-in has no rhythm score: the vault then uses the context only. The bank's own face check above 10 / 20 million VND stays as it is.
- eKYC down: a suspected transfer waits for staff, it never passes.

## What the numbers mean now
| Number | Meaning | Not |
|---|---|---|
| 73% (95% range 70-77%) | Strangers who know the PIN and are SUSPECTED at the PIN step, when 15% of owner entries are suspected too (E36, StrokePIN, 96 people) | "blocked": they may still pass the copied sentence |
| 70% to 46% (range 41-54%) | The same share on four shared digits, 15% budget, when the owner types in another run instead of the run of the template (E40). Say it wherever 73% is discussed | a figure for another day or for six digits: neither is measured |
| 85% at 25% | Same curve, the stricter cut for a large transfer to a new recipient | a second independent test: it is the SAME score, never multiply |
| 34% / 10% | Copied sentence, one try: strangers through / owners missed (E34, Aalto, English, same sitting) | Vietnamese sentences, or people already suspected at the PIN |
| 84% fewer interruptions, old Table 4 | Dropped: it assumed the PIN is scored at every transfer | |

**The two steps together (PIN, then sentence) have NOT been measured.** Do not multiply 73% and 34%: the same person types both.

## Design only, or not measured
- Threshold of the copied sentence in Vietnamese; people who have just failed a face scan; the coaching rules; age of the score inside a long session.
- Not visible to rhythm: someone who takes the phone after the owner has opened the wallet, and malware that acts after sign-in (only the app's own remote-control signal helps).
- SmartBot does not return key timings, so the box where the customer copies the sentence must be Innate's.

## Still to check before the hand-in
Try the real VNPT Money app: three failed face scans, then a small transfer, a screenshot of every screen. The flow rests on both: the fall-back to the PIN, and whether a transfer asks for an OTP only. No public VNPT page confirms the first, and the repo holds no screenshot yet.
