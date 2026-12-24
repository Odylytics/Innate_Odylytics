# E38: hardening the human/bot model against template-aware bots

Produced by `e38_adaptive_bots.py`. People: StrokePIN (97, 5-fold CV by person). Bots: the team's own generators, so these are SIMULATED attacks.
Share of sessions flagged as a machine at a threshold set for 5% of validation people's sessions. Human/bot model alone, without the owner model, the replay rule or the gates. Brackets: 95% bootstrap by person.

| Session | current | adversarial | +history |
|---|---|---|---|
| owner wrongly flagged | 5% [4, 6] | 5% [4, 6] | 7% [6, 8] |
| tactic 1 | 100% [100, 100] | 100% [100, 100] | 100% [100, 100] |
| tactic 2 | 100% [100, 100] | 100% [100, 100] | 100% [100, 100] |
| tactic 3 | 31% [30, 34] | 24% [22, 25] | 61% [59, 64] |
| tactic 4 | 71% [69, 73] | 65% [63, 67] | 88% [87, 90] |
| template-aware, Gaussian, scale 0.75-1.25 (seen in training) | 17% [15, 19] | 32% [30, 35] | 72% [69, 74] |
| replay +-10..30% (seen in training) | 15% [13, 17] | 35% [32, 37] | 93% [92, 95] |
| template-aware, scale 0.5 (UNSEEN) | 14% [12, 16] | 24% [22, 27] | 97% [96, 98] |
| template-aware, log-normal (UNSEEN) | 17% [15, 20] | 29% [26, 32] | 70% [67, 73] |
| template-aware, shared speed factor (UNSEEN) | 16% [14, 19] | 34% [32, 37] | 51% [49, 53] |
| average of the 3 entries (UNSEEN) | 12% [10, 14] | 25% [22, 27] | 100% [99, 100] |
| replay +-20% + speed change (UNSEEN) | 14% [12, 17] | 33% [30, 35] | 69% [67, 71] |
