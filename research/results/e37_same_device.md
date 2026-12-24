# E37: same-phone impostors and a commercially licensed owner model

Produced by `e37_same_device.py`. Real people only. KDUA-Mobile: CC BY 4.0, letters of one sentence as PIN-like 6-key entries (`kdua_loader.py`), 2922 entries, 70 people, 55 phones. StrokePIN: 9042 entries, 97 people, one phone each.
FAR@FRR x% = share of impostors accepted when x% of owner entries are rejected (lower is better). Brackets: 95% bootstrap by person (by phone for same-phone rows).

## A. Person or phone? (KDUA-Mobile, k=2, 5-fold CV by groups of people sharing phones)

Test rows: 2370 owner, 25704 impostor on another phone, 9678 impostor on the same phone (14 shared phones; people who share a phone are always in the same fold).

| Score | Impostor uses | EER | FAR@FRR5% | FAR@FRR15% |
|---|---|---|---|---|
| distance, no contact size (untrained) | another phone | 0.313 [0.290, 0.336] | 0.829 [0.786, 0.873] | 0.583 [0.507, 0.632] |
| distance, no contact size (untrained) | the SAME phone | 0.333 [0.275, 0.364] | 0.871 [0.757, 0.901] | 0.626 [0.501, 0.719] |
| LightGBM, timing only | another phone | 0.345 [0.319, 0.368] | 0.816 [0.766, 0.856] | 0.599 [0.541, 0.667] |
| LightGBM, timing only | the SAME phone | 0.388 [0.330, 0.415] | 0.879 [0.803, 0.904] | 0.679 [0.552, 0.752] |
| LightGBM, timing + touch offset (the product's features) | another phone | 0.308 [0.284, 0.329] | 0.777 [0.728, 0.822] | 0.537 [0.470, 0.614] |
| LightGBM, timing + touch offset (the product's features) | the SAME phone | 0.343 [0.268, 0.371] | 0.836 [0.724, 0.892] | 0.608 [0.452, 0.703] |
| LightGBM, + contact size | another phone | 0.118 [0.099, 0.140] | 0.174 [0.133, 0.217] | 0.099 [0.075, 0.133] |
| LightGBM, + contact size | the SAME phone | 0.385 [0.333, 0.408] | 0.916 [0.779, 0.966] | 0.765 [0.583, 0.814] |

## B. Owner model tested on StrokePIN PINs (k=3, impostor knows the PIN, another phone)

| Trained on | EER | FAR@FRR5% | FAR@FRR15% |
|---|---|---|---|
| nothing (distance, StrokePIN prior) | 0.159 [0.150, 0.170] | 0.567 [0.467, 0.687] | 0.172 [0.149, 0.198] |
| KDUA-Mobile only (CC BY 4.0), StrokePIN never seen | 0.162 [0.152, 0.173] | 0.480 [0.402, 0.561] | 0.176 [0.154, 0.200] |
| other StrokePIN people (CC BY-NC-SA 4.0), 5-fold CV | 0.135 [0.125, 0.144] | 0.280 [0.258, 0.310] | 0.121 [0.105, 0.138] |
