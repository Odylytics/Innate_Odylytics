# E36: friction budget and cause routing (97 people, scores from E29)

Produced by `e36_friction_budget.py`. Real people (StrokePIN), team-generated bots; the impostor uses another device (favours us).

## 1. Live fixed rule (A 0.35, gates on): share NOT allowed silently

| Group | known recipient | new recipient |
|---|---|---|
| owner | 11% [9, 13] | 45% [42, 49] |
| PIN-knowing impostor (other person, other device) | 73% [70, 75] | 96% [95, 97] |
| bot T1 uniform | 100% [100, 100] | 100% [100, 100] |
| bot T2 timing noise | 100% [100, 100] | 100% [100, 100] |
| bot T3 replay ±5% | 100% [100, 100] | 100% [100, 100] |
| bot T4 population sampling | 89% [87, 91] | 100% [99, 100] |
| replay ±10% | 100% [100, 100] | 100% [100, 100] |
| replay ±15% | 43% [39, 46] | 67% [63, 70] |
| replay ±20% | 24% [21, 27] | 66% [63, 70] |
| replay ±30% | 44% [41, 48] | 91% [89, 93] |
| template-aware bot (scale 1.0) | 18% [16, 21] | 38% [35, 42] |
| template-aware bot (scale 0.5) | 13% [11, 16] | 18% [15, 21] |

## 2. Friction budget: threshold calibrated on other people, per context

Mean [2.5, 97.5 percentile over 300 random splits by person]. Budget alpha = the share of genuine transfers the bank accepts to interrupt.

| Budget | context | owner interrupted | PIN-knowing impostor stopped | bot T4 stopped | replay ±15% stopped | template-aware 1.0 stopped |
|---|---|---|---|---|---|---|
| 5% | known | 5% [2, 8] | 48% [37, 57] | 83% [78, 87] | 34% [26, 39] | 6% [3, 9] |
| 5% | new | 5% [2, 8] | 48% [37, 57] | 83% [78, 87] | 34% [26, 39] | 6% [3, 9] |
| 10% | known | 10% [6, 14] | 66% [61, 70] | 90% [87, 93] | 41% [37, 46] | 13% [9, 17] |
| 10% | new | 10% [6, 14] | 66% [61, 70] | 90% [87, 93] | 41% [37, 46] | 13% [9, 17] |
| 15% | known | 15% [10, 20] | 73% [70, 77] | 94% [93, 96] | 45% [41, 50] | 17% [13, 21] |
| 15% | new | 15% [10, 20] | 73% [70, 77] | 94% [93, 96] | 45% [41, 50] | 17% [13, 21] |
| 20% | known | 20% [14, 26] | 80% [76, 83] | 97% [95, 98] | 49% [44, 54] | 21% [16, 25] |
| 20% | new | 20% [14, 26] | 80% [76, 83] | 97% [95, 98] | 49% [44, 54] | 21% [16, 25] |

Without per-context calibration (threshold from known recipients used on new ones), a 10% budget interrupts 61% [53, 69] of owners at new recipients.

### 2b. Trade-off curve (new recipient, mean over the same splits; plotted in the VNPT proposal)

| Budget | owner interrupted | PIN-knowing impostor stopped |
|---|---|---|
| 1% | 0.8% | 7.1% |
| 2% | 1.8% | 20.2% |
| 3% | 2.9% | 31.5% |
| 5% | 4.8% | 48.1% |
| 7% | 6.9% | 58.7% |
| 10% | 9.8% | 65.9% |
| 12.5% | 12.4% | 70.2% |
| 15% | 14.8% | 73.4% |
| 17.5% | 17.1% | 76.2% |
| 20% | 19.8% | 79.5% |
| 25% | 25.0% | 85.0% |
| 30% | 29.9% | 89.6% |
| 35% | 34.8% | 92.3% |
| 40% | 39.7% | 94.2% |
| 45% | 44.7% | 95.7% |
| 50% | 49.6% | 97.0% |

## 3. Cause routing: suspected cause among sessions stopped by the live rule (known recipient)

machine = human score < 0.5; other person = human >= 0.5 and owner < 0.5; unclear = stopped by the sum only.

| Group | stopped | machine | other person | unclear |
|---|---|---|---|---|
| owner | 125 | 56% | 41% | 3% |
| PIN-knowing impostor (other person, other device) | 1693 | 7% | 92% | 1% |
| bot T1 uniform | 1164 | 100% | 0% | 0% |
| bot T2 timing noise | 1164 | 100% | 0% | 0% |
| bot T3 replay ±5% | 1164 | 100% | 0% | 0% |
| bot T4 population sampling | 1039 | 62% | 37% | 1% |
| replay ±10% | 1164 | 100% | 0% | 0% |
| replay ±15% | 499 | 94% | 5% | 1% |
| replay ±20% | 284 | 77% | 20% | 3% |
| replay ±30% | 513 | 60% | 37% | 4% |
| template-aware bot (scale 1.0) | 212 | 91% | 8% | 2% |
| template-aware bot (scale 0.5) | 154 | 93% | 5% | 2% |

### 3b. Hold only on strong machine evidence

Share of ALL sessions put on hold as a machine. Old routing: stopped and human score < 0.5. New routing: human score < 0.3 (the live hold level, not tuned here; a replay sets the score to 0.1); weaker suspicion goes to the face check.

| Group | held, old routing | held, new routing | sent to the face check, new routing |
|---|---|---|---|
| owner | 6% [4, 8] | 1% [0, 2] | 10% [8, 12] |
| PIN-knowing impostor (other person, other device) | 5% [4, 6] | 0% [0, 1] | 72% [70, 75] |
| bot T1 uniform | 100% [100, 100] | 100% [100, 100] | 0% [0, 0] |
| bot T2 timing noise | 100% [100, 100] | 100% [100, 100] | 0% [0, 0] |
| bot T3 replay ±5% | 100% [100, 100] | 100% [100, 100] | 0% [0, 0] |
| bot T4 population sampling | 55% [52, 58] | 26% [23, 28] | 64% [60, 67] |
| replay ±10% | 100% [100, 100] | 100% [100, 100] | 0% [0, 0] |
| replay ±15% | 40% [37, 44] | 32% [29, 35] | 11% [9, 13] |
| replay ±20% | 19% [16, 21] | 4% [3, 5] | 20% [17, 23] |
| replay ±30% | 26% [22, 30] | 7% [5, 9] | 37% [33, 40] |
| template-aware bot (scale 1.0) | 16% [14, 19] | 4% [3, 6] | 14% [12, 16] |
| template-aware bot (scale 0.5) | 12% [10, 15] | 5% [4, 7] | 8% [6, 10] |

## 4. Impostor success if a stopped session must pass a face check (ASSUMED face errors, known recipient)

success = silently allowed + stopped x false match; owner failed = stopped x false non-match. Independence assumed.

| Face false match | Face false non-match | impostor success | owner wrongly failed |
|---|---|---|---|
| 0.1% | 2% | 27.3% | 0.2% |
| 1.0% | 5% | 28.0% | 0.5% |
| 5.0% | 10% | 30.9% | 1.1% |

The face check cannot recover the sessions that are never stopped: the silent-allow rate dominates.
