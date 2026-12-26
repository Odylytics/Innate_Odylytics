# Known limits

> Checked against the code and the result tables on 24/12/2026; the self-chosen question added on 26/12. This page is the one place for what Innate cannot do. Update it when a gap closes; other documents link here instead of repeating the list.

## What the measurements do not show
| Limit | Evidence |
|---|---|
| **No data from our own users.** People come from StrokePIN, Aalto, KDUA-Mobile, Touchalytics and CMU | [`../research/datasets.md`](../research/datasets.md) |
| **No real bots.** All attacks come from our own simulator, and the training and test bots share the same four generators. Sessions recorded over `adb` must stay a separate test set | [`../../attacker/README.md`](../../attacker/README.md) |
| **Owner and stranger on one shared phone is not measured for the PIN.** StrokePIN does not say who used which phone; its touch coordinates suggest one phone model for everybody. On a shared phone, touch contact size loses most of its power (error rate 0.12 against another phone, 0.39 on the same one): it describes the device, not the person | [E37](../../research/results/e37_same_device.md) |
| **The self-chosen question at the door has no measurement at all.** The answers are short and in Vietnamese, the rhythm cut is the one of the copied sentence, someone close may know the answer, and an owner may forget the exact words | [`flow.md`](flow.md) |
| **The PIN and the copied sentence were never measured together.** The same person types both, so 73% and 34% must not be multiplied | [`flow.md`](flow.md) |
| **73% is a same-run figure.** StrokePIN has each PIN typed five times in about 10 seconds. On four shared digits the share of strangers suspected falls from 70% to 46% when the owner types in another run; another day is not measured | E40 |
| StrokePIN holds 96 distinct people, not 97: one person is in it twice. Results older than E39 say 97; the rates do not change after rounding | [E39](../../research/results/e39_touch_signature.md) |
| Phone motion looks excellent (error rate 0.04) but identifies the phone. We make no claim from it | [E23](../../research/results/e23_imu_fusion.md) |

## Attacks that still get through
Rates for the live rule (threshold A 0.35, gates on, known recipient), from [E29](../../research/results/e29_cv_end_to_end.md):

- **Someone who knows the PIN: 27%.** With the learned models switched off, the fallback is far weaker: 89% ([rules only, A 0.25](../../research/results/e29_rules_only.md)). `backend/scripts/check_online.py` tells which mode the live API is in.
- **Replay with 15% noise: 57%.** The replay check (distance 0.07) catches everything up to 10% noise and nothing from 20% ([E5b](../../research/results/e5b_replay_real.md)). Its false alarms grow with the length of the history: about 0.2% at 4 sessions, an extrapolated 3% at 50.
- **A bot that knows the owner's profile: 82%.** Offline features raise the share flagged from 17% to 72% ([E38](../../research/results/e38_adaptive_bots.md)); they are not in the product.
- **Someone who takes the phone after the owner has signed in**, and malware that waits until then. Rhythm cannot see either; only the app's own remote-control signal helps.
- **A bot in the note field** whose kind the model has not seen ([E11](../../research/results/e11_text_field_bots.md)). The rule for text set without keys (`text_set_without_keys`) has no human data behind it, and a web page cannot see that event at all.

## The copied sentence
- The cut-off (`NHIP_TYPING_MAX_DIST` 1.40) comes from English sentences typed in one sitting ([E34](../../research/results/e34_typing_threshold.md)): 34% of strangers pass, 10% of owners are rejected. Owners will be rejected more often on another day, and nothing was measured in Vietnamese.
- The Vietnamese typing style (Telex or VNI, order of tone marks) is designed and coded but untested on real keyboards, and it is not used to recognise the owner. A phone web page cannot tell Telex from VNI.

## The live *Try it* app
- The unlock code goes out by email only, the weakest part of the recovery path.
- The owner is also locked out by a false `hold`: about 1% of owner transfers in E29.
- Anyone holding the public SDK key can lock a known account with wrong PINs. There is no limit per address. The code still goes to the owner, so this is a nuisance, not a way in.
- There is no voluntary re-enrolment: the PIN and its rhythm can be set again only through the emailed code after a lock. Design: [`../design/re-enrolment.md`](../design/re-enrolment.md).
- A profile that has drifted too far is frozen in the database (`frozen`), but the API does not report it.
- The SDK key ships in the web page, so an app user can score sessions for any `user_id`. A real product must call the API from the wallet's own server.
- The *Try it* page has no session token after sign-in.

## The VNPT prototype
Mock services, one process, no customer login, no rate limits, photos stored unencrypted, and short answers whose hashes could be guessed by whoever holds the database file: see [`mvp/`](../../contests/vnpt-ai-hackathon/mvp/README.md). The fall-back from three failed face scans to the PIN rests on the team's own use of the app; no public VNPT page confirms it and a screenshot is still missing.

## Rights
The models and `population_prior.json` derive from StrokePIN (CC BY-NC-SA 4.0): research and contests only. Commercial use needs the authors' permission or models trained on our own data. An owner model trained on commercially usable data exists as an experiment ([E37](../../research/results/e37_same_device.md)), not in the product.
