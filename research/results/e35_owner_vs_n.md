# E35 — owner recognition against the number of entries N

## A. StrokePIN (touch), whole system, known recipient

97 people, all PINs with 5 entries; the 5th entry is always the test. 95% CI by bootstrap over people. The impostor is another person on another phone (device noise helps the system).

| entries enrolled | rule | owner passes silently | impostor gets through |
|---|---|---|---|
| 2 | slides (A 0.25) | 72% [69, 75] | 16% [15, 18] |
| 2 | live (A 0.35 + gates) | 87% [85, 89] | 25% [23, 27] |
| 3 | slides (A 0.25) | 76% [73, 79] | 17% [15, 19] |
| 3 | live (A 0.35 + gates) | 90% [88, 91] | 27% [25, 30] |
| 4 | slides (A 0.25) | 77% [75, 80] | 17% [15, 19] |
| 4 | live (A 0.35 + gates) | 89% [88, 91] | 28% [26, 30] |

## B. CMU keyboard (proxy, NOT touch): enrol N entries

51 people, backend distance and prior; no learned model.

| N enrolled | owner accepted when 10% of impostors get through | owner accepted when 20% get through | EER |
|---|---|---|---|
| 3 | 24% [16, 33] | 38% [29, 48] | 37.3% |
| 5 | 25% [18, 34] | 44% [37, 54] | 33.3% |
| 10 | 34% [27, 43] | 59% [52, 67] | 27.8% |
| 25 | 54% [48, 63] | 76% [69, 83] | 21.5% |
| 50 | 66% [59, 73] | 84% [79, 90] | 18.0% |
| 100 | 79% [74, 84] | 92% [89, 95] | 13.9% |
| 200 | 88% [85, 92] | 95% [93, 97] | 10.8% |

## C. CMU keyboard: enrol N, then T later transfers with the backend's template update

| N enrolled | T transfers | owner accepted when 10% of impostors get through | owner accepted when 20% get through | EER |
|---|---|---|---|---|
| 3 | 0 | 24% [16, 33] | 38% [29, 48] | 37.3% |
| 3 | 20 | 38% [29, 48] | 57% [49, 66] | 28.8% |
| 3 | 50 | 39% [31, 49] | 59% [50, 68] | 28.0% |
| 3 | 150 | 41% [33, 52] | 60% [51, 69] | 27.6% |
| 10 | 0 | 34% [27, 43] | 59% [52, 67] | 27.8% |
| 10 | 20 | 61% [54, 70] | 80% [74, 87] | 19.8% |
| 10 | 50 | 67% [60, 75] | 83% [77, 89] | 18.4% |
| 10 | 150 | 70% [63, 78] | 85% [79, 91] | 17.3% |
