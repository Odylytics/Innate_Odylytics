# Innate for iOS: VNPT Money simulation

A SwiftUI app (iPhone, iOS 17+) for the VNPT AI Hackathon demo. It imitates signing in and sending money in VNPT Money and adds Innate.
It is not a VNPT app: the customer is fictional, the money is made up, and the VNPT services (eKYC, SmartBot, OTP) are simulated by the
team's round-2 API. The "Mô phỏng" button says so on every screen and shows the test PIN `159357`. Never type a real one.

The flow is the one in [`docs/product/flow.md`](../docs/product/flow.md). The API scores and picks the next step, the app shows it.

## Run

1. Start the API and leave it running (choose any staff key):

   ```bash
   cd contests/vnpt-ai-hackathon/mvp && TELLER_STAFF_KEY=choose-one PYTHONPATH=../../../backend uv run uvicorn teller.app:app --port 8100
   ```
2. Open `ios-app/Innate.xcodeproj`, pick an iPhone simulator, press Run.
3. In Simulator.app: Features → Face ID → Enrolled. While a scan is running, choose Matching Face or Non-matching Face.

A real iPhone offers "Nhập mã PIN" after a few failed scans. The simulator never does, so there the app counts three failed scans and
shows the same alert itself.

## The flow

| Part | What happens |
| --- | --- |
| Innate off | the wallet works as it always did: face or PIN, and an OTP for a transfer. Nothing is sent to the API |
| Turning it on, with consent | a live face compared with the photo the wallet has, the PIN 3 times, 3 questions to choose and answer. One sitting: left half-way, it starts again |
| Door, face matches | in, nothing is scored |
| Door, 3 failed scans, PIN | the entry is scored once. Owner: in. Someone else: one of the questions the owner chose. A machine, or remote control: closed |
| Door, self-chosen question | right answer in the owner's rhythm: in, but remembered as suspected. One of the two: a sentence to copy. Neither, or "Gặp nhân viên": closed |
| Door, copied sentence | owner's rhythm: in, but remembered as suspected. Other rhythm, or "Gặp nhân viên": closed |
| Closed door | the app does not say why. A live face opens it again, but not after a machine: then only the counter, or the hotline from another phone |
| Vault, low risk | OTP |
| Vault, suspected before | VNPT eKYC. A match sends the money, two mismatches go to staff |
| Vault, signs of coaching, or a flagged recipient | SmartBot asks 2–3 questions, then OTP, or a hold and "hang up" |
| Vault, phone under remote control | held |
| Held or with staff | the money stays in the wallet. The app asks every 4 seconds and shows what staff decided |
| No answer from the API | nothing opens and no money leaves. An outage is never a pass |

The PIN is not asked for again at the vault. The customer never sees a score or what was suspected, and the app never says "we will call
you": a scammer says that too, and a thief may be holding the phone.

## Test script

"Mô phỏng" picks the scene and with it what a phone would report by itself: a call, remote control, a flagged recipient, whose face eKYC
sees. A scene also fills in the transfer and gives the money back. "Hiện lớp Innate khi chấm nhịp" off shows daily use: an owner in their
own rhythm goes straight to the home page. "Thiết lập Innate lại từ đầu" starts with a new owner.

Type the way you always do while turning Innate on: later entries are compared with this rhythm.

| Scene | Do | Expect |
| --- | --- | --- |
| Turn it on | Đăng nhập, Matching Face, "Bật" on the home page, agree, Quét khuôn mặt, `159357` three times, choose and answer three questions | "Innate đã nhớ nhịp của bạn", then the home page, signed out |
| 1. Chủ ví | Đăng nhập, 3 × Non-matching Face, Nhập mã PIN, `159357` in your own rhythm. Chuyển tiền, type the test code on screen | "Đúng nhịp của bạn", then "Đã chuyển 500.000 ₫" |
| 2. Người biết mã PIN | Hand the phone to someone else: same way in, same PIN, then the question, with a wrong answer. Xác minh khuôn mặt | "Trả lời câu bạn đã chọn", for some people also "Chép lại câu này", then "Chưa mở được ví", also after the scan |
| 2, then the owner | Choose scene 1. Đăng nhập, 3 × Non-matching Face, the PIN, Xác minh khuôn mặt | "Chưa mở được ví", then "Đã xác minh khuôn mặt" and the home page |
| 2, at the vault | Someone else types the PIN, the owner answers the question. Chuyển tiền, scan twice | "Chưa khớp. Còn 1 lần.", then "Khoản này đang được kiểm tra" |
| 3. Mã độc | Matching Face. Chuyển tiền | "Khoản này đang được kiểm tra" |
| 3, with the PIN | 3 × Non-matching Face, the PIN | "Chưa mở được ví", and no face check is offered |
| 4. Bị gọi lừa | Matching Face. Chuyển tiền, answer "Gửi cho người quen", "Có người đọc qua điện thoại", "Chưa" | "Tạm giữ để bạn có thêm thời gian" |
| Staff | After scene 3 or 4 stay on the page and decide at http://localhost:8100 (right side, with the staff key) | "Đã chuyển 9.000.000 ₫" or "Đã huỷ lệnh chuyển" |
| Outage | Stop the API, then sign in with the PIN | "Innate chưa kiểm tra được", not signed in |

A scene can come out differently with real people: the scores are real, and the cut for typed answers and sentences comes from English typing
and is not calibrated for Vietnamese. If the owner is asked a question or a sentence, that is the flow working, not a fault of the app.

## On an iPhone

`localhost` is the phone itself there. Start the API with `--host 0.0.0.0` on a network you trust and create `Config/Local.xcconfig` (not
in git) with the address of the Mac. The simulator keeps using `localhost`:

    INNATE_API_URL[sdk=iphoneos*] = http:/$()/192.168.1.20:8100

Choose your team under Signing & Capabilities, or put it in the same file (`DEVELOPMENT_TEAM = …`) to keep it out of git. A free Apple
account is enough. The first time, trust it on the phone (Settings → General → VPN & Device Management) and allow Local Network and
Face ID. The address is built in: run again from Xcode after changing it. Networks at schools and offices often keep phone and Mac apart:
then connect the Mac to the phone's hotspot.

## Tests

    xcodebuild test -project Innate.xcodeproj -scheme Innate -destination 'platform=iOS Simulator,name=iPhone 17 Pro'

33 tests. They run without the API.

## Where things are

- `Core/SignIn.swift`: the fictional customer, Face ID, the session, the balance
- `Core/InnateGuard.swift`: how far the set-up is, and the questions at the door
- `Core/Recorder.swift`, `Core/Typed.swift`: key times and touch offsets of the PIN; key times of an answer or a copied sentence
- `Core/API.swift`: the calls to `contests/vnpt-ai-hackathon/mvp`
- `Core/Demo.swift`, `Screens/DemoPanel.swift`: the four scenes and their switches
- `Screens/HomeView.swift`, `PinView.swift`, `Keypad.swift`: the wallet up to the door
- `Screens/InnateSheet.swift`, `TypeBox.swift`: the Innate layer between the PIN and the home page
- `Screens/TransferView.swift`: the vault
- `Screens/FaceFrame.swift`: a drawn face. The app never opens the camera
- `Fonts/`: Manrope, SIL Open Font License 1.1 (listed in [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md))

## What leaves the phone

- PIN: when each key was pressed and how far off its centre the finger was. Never which key: the label is sent as `*`, and where the key is on the screen is not sent.
- Answers to the chosen questions: the text, of which the server keeps only a salted hash, and when each key was pressed, not which.
- Copied sentence: the text, which the server compares with the sentence it chose and then drops, and when each key was pressed, not which.
- Photo: the drawn face. With a real camera this would be the customer's photo, and the MVP keeps it unencrypted: delete its database afterwards.

The keypad is the app's own because iOS gives an app no touch data from the system keyboard.
