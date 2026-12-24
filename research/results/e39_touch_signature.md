# E39: touch signature example and a duplicate in StrokePIN

Produced by `e39_touch_signature.py`; the figure data is `e39_touch_signature.json` (derived from StrokePIN, CC BY-NC-SA 4.0).

| Person | entries of 112233 | mean hold | mean gap |
|---|---|---|---|
| A (user66) | 5 | 63 ms | 189 ms |
| B (user80) | 5 | 86 ms | 156 ms |

All people, same PIN (96 people): hold median 66 ms, 5th to 95th percentile 49 to 87; gap median 157 ms, 5th to 95th percentile 112 to 224. The pair is an illustration picked by hand, not a measurement.

## Duplicate person

Files with identical touch data (same times and coordinates, different session ids): [['user67', 'user77']]. StrokePIN therefore holds 96 distinct people, not 97.
E36 was recomputed without the scores of `user77` (models not retrained): stranger stopped at budgets 5/10/15/20% = 48/66/73/80%, the same as before after rounding;
every other rounded figure moves by at most 1 point. Experiments before E39 say "97 people"; read it as 96 distinct people. Submission text says 96.
Not checked: the effect of retraining without the duplicate, which could sit in the training and test folds at the same time (1 person of 96).
