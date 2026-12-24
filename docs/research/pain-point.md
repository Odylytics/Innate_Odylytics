# Pain point: what is verified, what is not (30/11/2026)

> Re-check of the pain point told on the Problem slide (`tools/momo/build_pptx.js`) and in [`pitch-story.md`](../product/pitch-story.md). Method: web search for each figure, then the MoMo and Báo Đầu Tư pages read in full. Most other figures below come from search summaries, not from opening each article; where that matters it is said. Companion: [`account-number-flow.md`](account-number-flow.md) §5.

## Short version

The three red numbers on the slide are real, but they measure how big the threat environment is, not how much of it Innate can catch. Two things weaken the story if left unsaid: most of the loss is fraud where the victim transfers money personally, and since 1/7/2024 large transfers already need a face or fingerprint check. The honest pain point is the gap *below* that threshold and the steps the face check does not see.

## 1. The figures on the slide

| Slide figure | Check | Source |
|---|---|---|
| 8 trillion+ VND lost to online scams, 2025 | Confirmed: Ministry of Public Security estimate for the full year. Another figure, over 6 trillion for the first 11 months, is consistent with it. All scam types, not only malware. | [VnEconomy](https://en.vneconomy.vn/cyberattack-damage-far-exceeds-traditional-crime-losses.htm), [SGGP](https://en.sggp.org.vn/online-scams-inflict-losses-exceeding-vnd6-trillion-in-vietnam-in-2025-post123051.html) |
| 34% of smartphone users hit by a malware incident, up from 23% | Confirmed: 34.13% in 2025 against 23.4% in **2024**. | [VietNamNet](https://vietnamnet.vn/en/over-34-of-vietnamese-smartphone-users-face-malware-related-security-risks-2575527.html) |
| 931 malware variants posing as popular apps | Confirmed, but it is 931 of **62,952** new mobile variants (about 1.5%). Say the denominator. | [VietNamNet](https://vietnamnet.vn/en/mobile-users-in-vietnam-face-surge-in-new-malware-attacks-2479643.html) |

Caveats: the malware figures come from nTrust, the anti-fraud app of the National Cybersecurity Association, measured by its own system (no independent audit). Fratantonio et al. (IEEE S&P 2017) studied Android up to 7.1.2: fine as the origin of the technique, dated as evidence for 2026. Closer to Vietnam: GoldDigger ([Group-IB](https://www.group-ib.com/media-center/press-releases/golddigger-trojan-vietnam/)), RedHook ([Cyble](https://cyble.com/blog/redhook-new-android-banking-targeting-in-vietnam/)), police warnings about fake VNeID and public-service apps ([Báo Lào Cai](https://baolaocai.vn/canh-bao-ma-doc-chiem-quyen-dien-thoai-trom-tien-tai-khoan-post374207.html)). The Malwarebytes 2026 source on the slide could not be found by search: re-check it before the deadline.

## 2. Two weak points

**a) The headline loss is mostly outside Innate's reach.** The most common scam of 2025 is impersonating the police: the victim transfers personally, right person on the right phone (see `account-number-flow.md` §5.3). An officer of the Ministry of Public Security's A05 department says criminals are moving to luring victims into paying fake shell companies ([Báo Đầu Tư, 26/09/2024](https://baodautu.vn/giao-dich-lua-dao-da-giam-50-sau-mot-thang-ap-dung-xac-thuc-sinh-trac-hoc-d225891.html)). No official figure was found for the share of cases done by remote-control malware or by someone who knows the PIN. The part Innate can catch has no number behind it.

**b) Decision 2345/QĐ-NHNN (in force 1/7/2024) already adds a biometric check on large transfers.**
- MoMo's own page: online transfer or e-wallet top-up above 10 million VND per transaction, or above 20 million per day cumulative, needs biometric verification; also a first-time customer or a new device ([MoMo, 05/06/2024](https://www.momo.vn/tin-tuc/thong-cao-bao-chi/momo-trien-khai-thuc-hien-quyet-dinh-2345-qdnhnn-6028)). The page does not say what happens below the threshold; press articles word the threshold slightly differently; the original decision text was not read.
- The State Bank's Director of the Payments Department says fraudulent transaction volume in August 2024 was down 50% against the average of the first seven months, and accounts linked to fraud down 72% (figures as reported by the newspaper, not checked against a primary source).
- Consequence: the Problem slide says every check passes and lists device, PIN, OTP and session. That list has no face check above 10 million. A judge from the wallet knows the rule and can challenge the claim.

## 3. The gap that is real (already argued in `account-number-flow.md` §5.3)

- Below 10 million per transfer and 20 million per day, PIN and OTP are the only checks: exactly the two things malware and a shoulder surfer can get.
- Above the threshold the face shows the owner is present at authentication time, while malware has already done the earlier steps (account number, bank). Police warnings describe fake apps that make the victim do the face check themselves. Banks also report deepfakes against biometrics (see `account-number-flow.md` §5.3).
- Innate scores the touches the face check does not see, and asks for more (`step_up`) only when the behaviour is abnormal. The regulator accepting friction at the right place (the 50% figure) supports that design.

## 4. What to say, what to avoid

| Say | Avoid |
|---|---|
| "Money leaves with the owner's own PIN, in the gap below the biometric threshold and in the steps the face check does not see." | "Every check passes" without the 10 million / 20 million threshold. |
| "Most scam losses are victim-authorised and out of scope; Innate targets takeover and PIN-knowing cases." | Using 8 trillion VND as the market Innate addresses. |
| "We have no official share for the addressable part; here is what we measured instead." | Inventing a share. |
| Our own limits: PIN-knowing impostor allowed 17% [15, 19], template-aware bot allowed 77-89% (E29). Innate raises the cost of the attack; it does not stop it. | "Blocks malware." |

## 5. Open items

- Find or derive a Vietnam figure for the addressable share (takeover malware, PIN-knowing); until then say it is unknown.
- Re-check the Malwarebytes 2026 source; consider replacing Fratantonio 2017 with a Vietnam-specific source on the slide.
- Read the original Decision 2345 text for the exact threshold wording ("from" or "over", and what applies below it).
- The submission files (`tools/momo/build_pptx.js`, `contests/momo-tech-contest/notes/proposal.md`) still say "ops dashboard" and "90 seconds"; rebuild after editing (`tools/momo/build_submission.sh`).
