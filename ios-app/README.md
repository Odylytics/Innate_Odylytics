# Innate for iOS: VNPT Money simulation

A SwiftUI app (iPhone, iOS 17+) for the VNPT AI Hackathon demo. It imitates signing in and sending money in VNPT Money and adds Innate.
It is not a VNPT app: the customer is fictional, the money is made up, and the VNPT services (eKYC, SmartBot, OTP) are simulated by the
team's round-2 API. The "Mô phỏng" button says so on every screen and shows the test password `159357`. Never type a real one.

The flow is the one in [`docs/product/flow.md`](../docs/product/flow.md). The API scores and picks the next step, the app shows it.

## Run

1. Start the API and leave it running (choose any staff key):

   ```bash
   cd contests/vnpt-ai-hackathon/mvp && TELLER_STAFF_KEY=choose-one PYTHONPATH=../../../backend uv run uvicorn teller.app:app --port 8100
   ```
2. Open `ios-app/Innate.xcodeproj`, pick an iPhone simulator, press Run.
3. In Simulator.app: Features → Face ID → Enrolled. While a scan is running, choose Matching Face or Non-matching Face.

A real iPhone offers "Enter Password" after a few failed scans. The simulator never does, so there the app counts three failed scans and
shows the same alert itself.

## The flow

| Part | What happens |
| --- | --- |
| Set-up, once, with consent | one face photo, the password 3 times, 3 sentences to copy |
| Door, face matches | in, nothing is scored |
| Door, 3 failed scans, password | the entry is scored once. Owner: in. Someone else: copy a sentence. Machine: stopped, staff call through another channel |
| Door, copied sentence | owner's rhythm: in, but remembered as suspected. Other rhythm: staff. Typing the password again does not clear it |
| Vault, low risk | OTP |
| Vault, suspected before | VNPT eKYC; two mismatches go to staff |
| Vault, signs of coaching | SmartBot asks 2–3 questions, then OTP, or a hold and "hang up" |
| Vault, phone under remote control | held, staff call |
| No answer from the API | nothing opens and no money leaves. An outage is never a pass |

The password is not asked for again at the vault, and the customer never sees a score or what was suspected.

## Test script

"Mô phỏng" picks the scene and with it what a phone would report by itself: a call, remote control, whose face eKYC sees. It also has
"Thiết lập Innate lại từ đầu" to start with a new owner. Type the way you always do during set-up: this rhythm is what later entries are compared with.

| Scene | Do | Expect |
| --- | --- | --- |
| Set-up | Đăng nhập (no face scan the first time), agree, take the photo, `159357` three times, copy three sentences | "Innate đã nhớ nhịp của bạn", then the home page, still signed out |
| 1. Chủ ví | Đăng nhập, 3 × Non-matching Face, Enter Password, `159357` in your own rhythm. Chuyển tiền, type the test code on screen | "Đúng nhịp của bạn", then "Đã chuyển 500.000 ₫" |
| 2. Người biết mật khẩu | Hand the phone to someone else: same way in, same password, then the sentence | "Chép lại câu này", then "Cần gặp nhân viên" |
| 2b. At the vault | Someone else types the password, the owner copies the sentence. Chuyển tiền, scan twice | "Chưa khớp", then "Nhân viên sẽ xem lệnh này" |
| 3. Mã độc | Matching Face. Chuyển tiền | "Lệnh đang được tạm giữ" |
| 4. Bị gọi lừa | Matching Face. Chuyển tiền, answer "Gửi cho người quen", "Có người đọc qua điện thoại", "Chưa" | "Tạm giữ để bạn có thêm thời gian" |
| Outage | Stop the API, then sign in with the password | "Innate chưa kiểm tra được", not signed in |

After scene 2 the customer stays suspected. Staff clear it at http://localhost:8100 (right side, with the staff key), or start over with a new owner.

A scene can come out differently with real people: the scores are real, and the cut for the copied sentence comes from English typing and
is not calibrated for Vietnamese. If the owner is asked to copy a sentence, that is the flow working, not a fault of the app.

## On an iPhone

`localhost` is the phone itself there. Start the API with `--host 0.0.0.0` on a network you trust, create `Config/Local.xcconfig` (not in
git) with the address of the Mac, and choose your team under Signing & Capabilities:

    INNATE_API_URL = http:/$()/192.168.1.20:8100

## Tests

    xcodebuild test -project Innate.xcodeproj -scheme Innate -destination 'platform=iOS Simulator,name=iPhone 17 Pro'

They run without the API.

## Where things are

- `Core/SignIn.swift`: the fictional customer, Face ID, the session, the balance
- `Core/InnateGuard.swift`: set-up progress and the two questions at the door
- `Core/Recorder.swift`, `Core/Typed.swift`: key times and touch offsets of the password; key times of a copied sentence
- `Core/API.swift`: the calls to `contests/vnpt-ai-hackathon/mvp`
- `Core/Demo.swift`, `Screens/DemoPanel.swift`: the four scenes and their switches
- `Screens/HomeView.swift`, `PasswordView.swift`, `Keypad.swift`: the wallet up to the door
- `Screens/InnateSheet.swift`, `CopyBox.swift`: the Innate layer between the password and the home page
- `Screens/TransferView.swift`: the vault
- `Screens/FaceFrame.swift`: a drawn face. The app never opens the camera
- `Fonts/`: Manrope, SIL Open Font License 1.1 (listed in [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md))

## What leaves the phone

- Password: when each key was pressed and how far off its centre the finger was. Never which key: the label is sent as `*`, and where the key is on the screen is not sent.
- Copied sentence: the text, which the server compares with the sentence it chose and then drops, and when each key was pressed, not which.
- Photo: the drawn face. With a real camera this would be the customer's photo, and the MVP keeps it unencrypted: delete its database afterwards.

The keypad is the app's own because iOS gives an app no touch data from the system keyboard.
