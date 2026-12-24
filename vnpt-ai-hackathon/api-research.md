# VNPT APIs Innate needs: how they work and what they mean for us

> Researched 24/12/2026 from public pages. **Nothing was called: we have no keys yet.** The official eKYC API page needs a login, so the details come from copies of VNPT documents (dated 2025) in public repos of earlier contest teams. The 2026 contest may use other URLs, quotas or versions: check against the documents the organizers send.
>
> Confidence: **[V]** = copy of a VNPT document or VNPT Postman file; **[T]** = another team's notes or code.

## Which API for which suspicion

| Innate suspects | VNPT API | Calls |
|---|---|---|
| Someone else | eKYC | upload selfie → liveness → mask → compare-general |
| The owner is being deceived | SmartBot | `/v1/conversation`, hand over to staff with `chuyen_gdv` |
| A machine | None | hold, verify on another channel; SmartVoice call is an extension |

## Common to eKYC, SmartBot and SmartVoice
- Host `https://api.idg.vnpt.vn`, except SmartBot streaming: `https://assistant-stream.vnpt.vn`. **[V]**
- Headers: `Authorization: Bearer …`, `Token-id`, `Token-key`; eKYC also `mac-address` (samples use `TEST1`). **[V]**
- Token: `POST /auth/oauth/token` with the account's username and password (`grant_type: password`). **[V]** It lasts about 8 hours, and each product has its own keys. **[T]**
- Success codes differ: eKYC `IDG-00000000`, SmartBot streaming `IDG-00000200`. **[V]**

## eKYC [V]

| Step | Endpoint | Send | Read |
|---|---|---|---|
| Upload | `POST /file-service/v1/addFile` (multipart) | `file`, `title` | `object.hash`, **usable for 7 days only** |
| Liveness, 1 photo | `POST /ai/v1/face/liveness` | `img` | `liveness` success/failure, `is_eye_open`, `liveness_prob` |
| Liveness, far + near photo | `POST /ai/v1/face/liveness-3d` (web: `/ai/v1/web/face/liveness-3d`) | `far_img`, `near_img`, optional `scan3d` | same fields |
| Covered face | `POST /ai/v1/face/mask` (web: `/ai/v1/web/face/mask`) | `img` | `masked` yes/no |
| Two face photos | `POST /ai/v1/face/compare-general` | `img_face1`, `img_face2`, `thres_level` | `msg` MATCH/NOMATCH, `prob`, `multiple_faces` |
| Selfie against ID photo | `POST /ai/v1/face/compare` (web: `/ai/v1/web/face/compare`) | `img_front`, `img_face` | `msg`, `prob` |

All of the `/ai/` calls also take `token` and `client_session`.

Traps:
- **`liveness_prob` runs backwards:** below 0.5 is a real person, 0.5 or more is fake. Decide on `liveness`, not on this number.
- **`thres_level`:** `easy` ≥ 85%, `normal` ≥ 90%, `strict` ≥ 97%. Start with `normal`; measure before choosing `strict`.
- **The path needs `/ai`.** The spec sheet writes `/v1/face/compare-general`, the Postman file `/ai/v1/face/compare-general`. One team got error 500 without `/ai` and switched to `compare`. Test this first; `compare` is the fallback.
- **No web version of compare-general** is in the web Postman file. Our server can call the app URL.
- Check `multiple_faces` too: a match with two people in the photo is not a clean pass.

## SmartBot
- `POST https://assistant-stream.vnpt.vn/v1/conversation`, answer as server-sent events. Body: `bot_id`, `sender_id`, `text`, `input_channel`, `session_id`, `metadata`, `settings.system_prompt`, `settings.advance_prompt`. **[V]**
- Stream state in `card_data_info.status`: 0 = complete, 1 = more coming, 2 = last part. **[V]**
- Prompts sent by API only work if advanced knowledge ("tri thức nâng cao") is on in the bot's settings. **[V]**
- `quickreply` cards give fixed answer buttons; a card of type **`chuyen_gdv` means hand over to a person**. Both fit our dialogue. **[V]**
- Variables go in `metadata.button_variables`, all as strings, and must first exist in the bot script. **[V]**
- If an answer looks like another intent, the bot jumps to that intent's script and loses the question. Scam victims' answers are free text, so prefer buttons and test this. **[T]**
- A non-streaming version exists: `POST https://api.idg.vnpt.vn/assistant-service/v1/standard/sb`. **[V]** Simpler for the MVP if the organizers enable it.

## SmartVoice (extension only) [T]
- Speech to text: `POST /stt-service/v1/grpc/standard`, multipart `audioFile` + `clientSession` (required); 16 kHz mono WAV in the sample.
- Text to speech: `POST /tts-service/v2/standard` or `/tts-service/v2/grpc`; `region` picks the voice; audio links last 24 hours.

## What this means for the design
1. **Keys stay on the server** and the browser never calls VNPT directly. The account password is needed for tokens, so it belongs in server env vars.
2. **Keep the enrolment photo on the bank's side** and upload it again when its hash is over 7 days old. This matches section 7 of the proposal. Photos do reach VNPT storage, so the consent text must say so.
3. **One face check is 5 calls:** 2 uploads (1 while the enrolment hash is fresh) + 3 checks. With liveness-3d it is 6. The 300 ms target covers Innate scoring only, not this.
4. **One-photo liveness is the weaker option.** Prefer far + near if our keys allow it. Neither proves that an image came from a live camera, so a tampered client could still send a prepared photo; VNPT's SDK may help, not checked.
5. **SmartBot never decides.** Map its answer to a fixed list on our server and treat anything unexpected as "send to staff".
6. **Send SmartBot the minimum:** the suspected scenario and a random session id, not names, account numbers or touch data.
7. **Fits the backend:** `backend/app/mailer.py` already calls an outside API with the standard library, a timeout and error handling.

## A similar public project
[FIDES](https://github.com/NguyenVuAnNhan/FIDES) (June-July 2026) has a "Shield" module that interrupts a suspicious transfer and runs VNPT eKYC, speech to text, SmartBot scam detection and voice stress analysis. This overlaps with features 5 and 8 of our comparison table and possibly 7. Only its README and adapter document were read. Criterion 3.2 counts open-source solutions, so the proposal's comparison should address it. In what we read there is no touch or PIN behaviour, owner template or friction budget.

## VNPT Money and VNPT Pay: what we could verify (24/12/2026)
Read through search extracts of VNPT's own pages; the network policy of the work session blocked the pages themselves. **Open each link once before the pitch.**

| Fact | Source |
|---|---|
| The VNPT Money app holds both the VNPT Pay wallet and the Mobile Money account, with one shared password | [FAQ](https://vnptpay.vn/web/mm_faq) |
| Authentication: password, device biometrics, SMS OTP, Smart OTP (own PIN), Facepay | [Wallet terms](https://vnptpay.vn/web/trogiup), [Smart OTP](https://vnptmedia.vn/tin-tuc/202508/smartotp-bao-ve-giao-dich-vnpt-money-nhanh-chong-va-an-toan-tuyet-doi-b81099f/) |
| Face check: above 10 million VND per transfer or 20 million per day, on a new device, for the first transaction | [6/2024](https://vnptmedia.vn/tin-tuc/202406/vnpt-money-ra-mat-tinh-nang-cap-nhat-du-lieu-sinh-trac-hoc-tu-the-cccd-gan-chip-1ae05aa/), [4/2026](https://vnptmedia.vn/tin-tuc/202604/vnpt-money-chinh-thuc-dieu-chinh-han-muc-va-nang-cap-tien-ich-tai-khoan-tien-di-dong-mobile-money-0161dae/) |
| VNPT-Media may lock or pause suspicious transactions | [Wallet terms](https://vnptpay.vn/web/trogiup) |
| VNPT Money warned of five scams in 11/2026, two of them ours (device takeover by fake officials, urgent transfers) | [Warning](https://vnptmedia.vn/tin-tuc/202611/vnpt-money-canh-bao-nhan-dien-5-thu-doan-lua-dao-chu-dong-bao-ve-tai-khoan-7ce06fd/) |
| VNPT eKYC 2.0.0 passed iBeta PAD Level 2 (3/2026) | [iBeta list](https://www.ibeta.com/iso-30107-3-presentation-attack-detection-confirmation-letters/) |

Not known, ask VNPT-Media:
- Sign-in: the team settled on this flow on 24/12: the app scans the face, falls back to the PIN after three failed scans, and Innate scores that PIN entry. It comes from the team's own knowledge of the app. The public pages we read only list password and device biometrics as ways to authenticate, so take a screenshot of the real app before the pitch.
- Password length: the home page says 6 digits, a terms page says 8 to 15 characters. Our results are for 6-digit PINs only.
- Whether the password is typed on an in-app number pad (needed for touch position) or the system keyboard (timing only).
- How many customers confirm by fingerprint, where there is no PIN entry to read.
- The number of VNPT Money users. No recent figure found.
- Whether Innate suits the VNPT Pay payment gateway for merchants. Not checked; the proposal covers the wallet app only.

## Sources added to the proposal on 24/12 (second audit)
Seen only as search results and their summaries: the sites are blocked from the cloud session. **A team member must open each link once before hand-in.**

| Claim in the proposal | Link |
|---|---|
| A05 deputy head at Smart Banking 2026 (22/10/2026): biometric checks at many banks are still bypassed, in places with a still photo or a short video | [VnExpress](https://vnexpress.net/xac-thuc-sinh-trac-hoc-o-nhieu-ngan-hang-van-bi-vuot-qua-5135657.html), [CafeF](https://cafef.vn/dai-dien-cong-an-canh-bao-sinh-trac-hoc-cua-nhieu-ngan-hang-van-bi-qua-mat-bang-anh-tinh-video-ngan-188261023105545049.chn) |
| TPBank scores the sign-in device, the recipient and the time, then asks for ID card and face (8/2026) | [Dan tri](https://dantri.com.vn/kinh-doanh/tpbank-gioi-thieu-ung-dung-ai-canh-bao-som-giao-dich-bat-thuong-bao-ve-khach-hang-20260819102838838.htm), [VNBA](https://vnba.org.vn/vi/tpbank-gioi-thieu-giai-phap-ai-phong-chong-gian-lan-tai-su-kien-chuyen-doi-so-nganh-ngan-hang-2026-23223.htm) |
| A Visa expert says work is under way to bring behaviour analysis to Vietnam (12/2026) | [Dan tri](https://dantri.com.vn/kinh-doanh/chuyen-gia-visa-hien-ke-giup-ngan-hang-nhan-dien-giao-dich-dang-ngo-chan-lua-dao-deepfake-20261223104355886.htm) |

## To ask the organizers
- [ ] Which keys do Top 20 teams get, when, and with what quota and rate limit?
- [ ] Are `liveness-3d` and `compare-general` enabled for the contest?
- [ ] Is `settings.system_prompt` enabled on contest bots? Is the non-streaming API?
- [ ] How long does VNPT keep uploaded face photos, and can we delete them?
- [ ] Is there a sandbox for volunteers' photos?

## Sources
- [E-Flow-Agent](https://github.com/nguyenquocviet2005/E-Flow-Agent): VNPT eKYC API description 2025 and "Hackathon" Postman files; STT sample code
- [VietnameseHackAIthon2026-SocialMedia](https://github.com/KidCute1412/VietnameseHackAIthon2026-SocialMedia): text of VNPT's SmartBot streaming guide; the team's own SmartBot notes
- [phylab](https://github.com/khanhhocly123-cell/phylab): the team's summary of VNPT APIs, including SmartVoice
- Official, login needed: [eKYC API documents](https://ekyc.vnpt.vn/admin-dashboard/vi/documents/api)

Some of these repos contain other people's access keys. Never copy or use them.
