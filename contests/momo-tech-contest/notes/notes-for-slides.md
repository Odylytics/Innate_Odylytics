# Notes for the slide owner (02/12/2026)

Changes in the product that the deck (`tools/momo/build_pptx.js`) does not reflect yet. Rebuild with `tools/momo/build_submission.sh` after editing.

## 1. Cite the Aalto dataset

The deck never names Aalto, not even in a "Sources:" line, yet two things on it come from Aalto data:

- **"A longer typed sentence" (Limits and roadmap slide):** "impostors getting in fell from 81% to 49%" is E13, measured on Aalto typing (2,260 people, timing only, English).
- **The step-up typing check (product, since 02/12):** its threshold is calibrated on Aalto (E34, 1,000 people). If a slide or note says how the sentence check decides, cite Aalto there.

Add to the "Sources:" line of each slide that uses these figures (deck rule: author, venue, year; no DOIs, no internal codes like E13):

> Palin et al., MobileHCI 2019 (Aalto typing data)

Full reference, for the README or notes: Palin, K., Feit, A. M., Kim, S., Kristensson, P. O., Oulasvirta, A. (2019). *How do People Type on Mobile Devices? Observations from a Study with 37,000 Volunteers.* MobileHCI 2019. No data licence is stated: research use only, nothing derived from it ships except the threshold value (see `THIRD_PARTY_NOTICES.md`).

## 2. The step-up typing check changed (merged 02/12)

- The set-up copies **3 short English sentences** (was Vietnamese); the step-up shows **one** new sentence (was: a second one after a miss).
- **One miss locks** transfers and emails the code. A sentence typed wrong, or with too few keys, is just typed again.
- Threshold 1.40 = E34 single try on Aalto: the owner is rejected about **10%**, a PIN-knowing impostor gets through about **34%**. Measured on English, enrol and verify in one sitting, so real owners days later may be rejected more often. Say "measured on public English typing data", not "on our users".
- Source of the figures: `research/results/e34_typing_threshold.md`.

If the deck says "2 misses lock", "a second sentence" or describes the sentence as Vietnamese, update it.
