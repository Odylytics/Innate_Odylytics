# Flow đã chốt của Innate, bản cho đội làm video

> Soạn 24/12/2026, sửa 26/12/2026: ở cửa giờ hỏi câu khách tự chọn, chép câu chỉ còn là bước dự phòng. Bản kỹ thuật: [`../../../docs/product/flow.md`](../../../docs/product/flow.md). Hồ sơ: [`../submission/`](../submission/). Nếu video và hồ sơ khác nhau thì theo hồ sơ.

## 1. Nói trong một câu
**Innate nhận ra chủ ví qua cách chạm khi nhập mã PIN: chấm một lần ở cửa (đăng nhập), rồi mang điểm đó theo phiên tới két (chuyển tiền).**

Vấn đề cần cho người xem thấy: mã PIN chỉ cho biết *nhập đúng hay sai*, không cho biết *ai đang nhập*.

## 2. Toàn bộ flow

```mermaid
flowchart TD
    A[Mở ví, quét khuôn mặt] -->|Khớp| V[Vào ví, không có điểm nhịp]
    A -->|Trượt 3 lần| P[Nhập PIN, Innate chấm nhịp một lần]
    P -->|Đúng chủ| W[Vào ví, mang theo điểm]
    P -->|Nghi người khác| C[SmartBot hỏi câu khách tự chọn, Innate xét đáp án và nhịp gõ]
    P -->|Nghi là máy| M[Dừng, xác minh qua kênh khác]
    C -->|Đúng đáp án và giống nhịp| S[Vào ví, mang dấu từng bị nghi]
    C -->|Chỉ đúng một trong hai| B[Chép thêm một câu cho sẵn]
    C -->|Sai cả hai, hoặc khách chọn gặp nhân viên| N[Gặp nhân viên]
    B -->|Đúng câu và giống nhịp| S
    B -->|Không giống| N
    V --> K[Két: chuyển tiền, không hỏi lại PIN]
    W --> K
    S --> K
    K -->|Rủi ro thấp| O[Mã OTP, tiền đi]
    K -->|Nghi người khác| E[VNPT eKYC, quét mặt sống]
    K -->|Nghi bị dẫn dắt| D[SmartBot hỏi 2-3 câu]
    K -->|Máy bị điều khiển| H[Tạm giữ, nhân viên gọi]
```

### Chuẩn bị (một lần, khi khách đồng ý)
Khách nhập PIN 3–5 lần, chọn 3 câu hỏi riêng và trả lời để Innate học nhịp gõ, rồi đăng ký một ảnh khuôn mặt.

### Cửa: đăng nhập

| Tình huống | Khách thấy gì | Bên trong |
|---|---|---|
| Quét mặt khớp | Vào ví ngay | Không có điểm nhịp. Lúc chuyển tiền chỉ dựa vào bối cảnh |
| Trượt 3 lần, nhập PIN đúng nhịp | Vào ví như thường | Điểm được giữ theo phiên |
| Nhập PIN đúng nhưng **nghi người khác** | Câu hỏi đã tự chọn, ví dụ "Món bạn hay nấu cuối tuần?" | SmartBot đưa câu hỏi, **Innate** xét đáp án và nhịp gõ |
| … đúng đáp án và giống nhịp | Vào ví | Phiên mang dấu **"từng bị nghi"** |
| … chỉ đúng một trong hai | "Chép lại câu này" | Bước dự phòng: đúng câu và giống nhịp thì vào, mang dấu; không thì gặp nhân viên |
| … sai cả hai | Ví chưa mở, gặp nhân viên | Nhập lại PIN không gỡ được |
| … bấm "Gặp nhân viên" | Nhân viên tiếp nhận | Nút này luôn có ở cả hai câu |
| Nhập PIN mà **rõ là máy** | Dừng, xác minh qua kênh khác | Ví dụ phát lại lần nhập cũ, nhịp đều như máy. Mới hơi giống máy thì chỉ bị hỏi thêm |

Trượt mặt 3 lần **không** bị coi là dấu hiệu xấu: chủ thật cũng trượt khi thiếu sáng hay đeo khẩu trang.

### Két: chuyển tiền
**Không hỏi lại PIN.** Innate cộng điểm từ cửa với bối cảnh do ứng dụng gửi: người nhận mới hay quen, số tiền, đang có cuộc gọi, máy bị điều khiển từ xa.

| Innate nghi gì | Khách gặp gì | Kết thúc |
|---|---|---|
| Không có gì lạ | Mã OTP như ví đang làm | Tiền đi |
| **Người khác:** từng bị nghi, và gửi cho người mới hoặc khoản lớn | VNPT eKYC: quét mặt sống, so với ảnh đã đăng ký | Khớp thì tiền đi và gỡ dấu nghi. Không khớp thì nhân viên xem |
| **Bị dẫn dắt:** đúng chủ, nhưng đang nghe điện thoại, người nhận mới, khoản lớn | SmartBot hỏi 2–3 câu, có câu ngoài dự tính | Ổn thì OTP. Đáng ngờ thì giữ tiền, mời khách cúp máy, nhân viên gọi từ tổng đài |
| **Máy bị điều khiển từ xa** | Tạm giữ | Nhân viên gọi qua kênh khác |

### Ai làm việc gì (dễ nói nhầm nhất)

| Ai | Làm gì | Không làm gì |
|---|---|---|
| AI của Innate | Nhận ra **ai** đang chạm: chủ, người khác hay máy | Không biết khách có đang bị lừa hay không |
| Luật + SmartBot | Phát hiện khả năng bị dẫn dắt | SmartBot không quyết định giữ hay thả tiền, không chấm nhịp gõ |
| VNPT eKYC | Xác minh khuôn mặt | |
| Nhân viên | Xem hồ sơ, gọi khách, kết luận | |
| **VNPT Money** | **Quyết định cuối cùng** | |

## 3. Bốn cảnh nên quay
Đúng bốn cảnh của Hình 14 trong hồ sơ. 2b và 3b là cảnh thêm, cũng có trong hồ sơ (mục 2.2).

| Cảnh | Diễn biến | Kết quả trên màn hình |
|---|---|---|
| **1. Chủ ví** | Hà đeo khẩu trang, quét mặt trượt 3 lần, nhập PIN như mọi ngày, chuyển 500.000 ₫ cho mẹ | Vào ví → OTP → Đã chuyển |
| **2. Người biết PIN** | Bảo cầm máy Hà, trượt mặt 3 lần, nhập đúng PIN. Nhịp khác, bị hỏi câu Hà đã chọn. Bảo đoán sai, nhịp gõ cũng khác | Gặp nhân viên, ví chưa mở |
| 2b (nên có) | *Giả sử* Bảo qua được bước hỏi thêm: chuyển tiền cho tài khoản mới thì phải quét mặt | Mặt không khớp, tiền được giữ |
| **3. Bot ở cửa** | Máy tự nhập đúng PIN, nhịp đều tăm tắp | Dừng ngay lúc đăng nhập, xác minh qua kênh khác |
| 3b (nên có): máy bị điều khiển ở két | Hà vừa mở ví bằng khuôn mặt, mã độc tự điền lệnh chuyển. Ứng dụng báo máy bị điều khiển | Tạm giữ, nhân viên gọi |
| **4. Bị gọi lừa** | Chính Hà chuyển tiền theo lời "công an" giả. SmartBot hỏi "Bạn nhận được số tài khoản này bằng cách nào?" | Giữ tiền, mời cúp máy |

Cảnh 3 và 3b là hai tình huống khác nhau. Ở cửa, Innate nhận ra bot qua nhịp nhập PIN. Ở két không có lần nhập PIN nào: Innate dựa vào tín hiệu điều khiển từ xa do ứng dụng gửi, nên đừng nói Innate thấy mã độc qua nhịp PIN trong cảnh 3b.

## 4. Lời dẫn gợi ý (khoảng 2–3 phút)

| Đoạn | Hình | Lời dẫn |
|---|---|---|
| Mở đầu | Phòng tối, một người ngủ, điện thoại sáng lên | Một đêm tháng 6 năm 2025 ở TP.HCM, một người đàn ông đang ngủ. Trong 58 phút, mười lần chuyển tiền lấy đi 31,73 triệu đồng từ ví của anh. Đúng điện thoại. Đúng mật khẩu. Chỉ có người nhập là khác. |
| Vấn đề | Dãy chấm PIN | Mã PIN biết bạn nhập đúng hay sai. Nó không biết ai đang nhập. |
| Innate | Cận cảnh ngón tay, các vạch thời gian | Mỗi người có một nhịp chạm riêng: giữ phím bao lâu, nghỉ bao lâu, chạm lệch về đâu. Innate đọc nhịp đó ngay trong lần nhập PIN. |
| Cảnh 1 | Hà đăng nhập, chuyển tiền | Với chủ ví, mọi thứ như cũ. Quét mặt không được thì nhập PIN. Đúng nhịp, vào ví, một mã OTP, tiền đi. |
| Cảnh 2 | Bảo nhập PIN, trả lời câu hỏi | Người khác biết PIN thì nhịp vẫn khác. Trợ lý hỏi một câu mà Hà đã tự chọn. Đáp án sai, nhịp gõ cũng không giống, ví chưa mở, nhân viên vào cuộc. |
| Cảnh 2b | Quét mặt ở két | Nếu người đó vẫn vào được, dấu "từng bị nghi" đi theo tới lúc chuyển tiền. Lúc này cần một khuôn mặt mà họ không có. |
| Cảnh 3 | Các chấm PIN tự hiện, đều nhau | Bot biết đúng PIN, nhưng không ai gõ đều như thế. Phiên đăng nhập dừng ngay ở cửa. |
| Cảnh 3b | Lệnh chuyển tự điền | Máy bị điều khiển từ xa thì quét mặt hay hỏi thêm đều vô ích. Lệnh được giữ lại, nhân viên gọi qua kênh khác. |
| Cảnh 4 | Khung chat SmartBot | Khó nhất là khi chính chủ đang bị lừa. Nhịp vẫn đúng, nhưng hoàn cảnh thì lạ. Trợ lý hỏi một câu mà kẻ lừa chưa kịp dặn trước. |
| Kết | Logo innate | Innate chấm một lần ở cửa, và theo bạn tới két. Im lặng khi mọi thứ bình thường, lên tiếng đúng lúc có chuyện. |

## 5. Con số được phép dùng

| Số | Nói thế này | Không nói |
|---|---|---|
| **73%** | "Nghi được 73% lần nhập của người lạ biết đúng PIN, khi 15% lần nhập của chủ thật bị nghi nhầm. Thử trên dữ liệu công khai của 96 người, trong cùng một lượt gõ" | "Chặn 73% kẻ gian", "chính xác 73%" |
| **46%** | Dùng khi có người hỏi sâu về 73%: "Thử trên bốn chữ số, khi chủ gõ ở lượt khác, tỷ lệ nghi được người lạ giảm từ 70% xuống 46%. Vòng 2 sẽ đo khác ngày" | "Ngoài đời là 46%": khác ngày chưa ai đo |
| **100%** | "Bot đơn giản và phiên phát lại lệch tới 10% đều bị nhận ra (bot do đội mô phỏng)" | "Bắt 100% bot" |
| **6.000 tỷ đồng** | "Thiệt hại ước tính do lừa đảo trực tuyến tại Việt Nam trong 11 tháng đầu năm 2025" (nguồn [5] trong hồ sơ) | |
| **58 phút, 10 lần, 31,73 triệu** | Vụ ở TP.HCM, tháng 6/2025 (nguồn [2]) | |

Đã bỏ, đừng dùng lại: "giảm 84%", "chỉ xem ví", "chấm PIN ở mỗi lệnh chuyển".

## 6. Đừng nói, đừng quay
- **Innate đã chặn hoặc sẽ chặn được vụ mở đầu.** Không ai có dữ liệu chạm của vụ đó. Không nêu tên, không nêu mật khẩu, không nói hai người quan hệ thế nào.
- **Câu hỏi tự chọn chặn được bao nhiêu phần trăm.** Bước này chưa có số đo nào.
- **Hai bước PIN và chép câu cộng lại chặn bao nhiêu phần trăm.** Đội chưa đo, và không được nhân hai con số với nhau.
- **VNPT đã hợp tác hoặc đang dùng Innate.** Chưa có thỏa thuận nào. Nói "đề xuất cho VNPT Money".
- **Innate khóa tài khoản, hay AI tự giữ tiền.** Innate chỉ khuyến nghị.
- Tên hay logo MoMo, giải thưởng cuộc thi khác, giao diện giống hệt ứng dụng của ai.
- PIN thật, khuôn mặt hay số tài khoản thật của bất kỳ ai. Chỉ dùng PIN thử `159357`.
- Logo: chỉ dùng chữ **innate** (`docs/brand/asset-pack/logo/`), không ghép thêm biểu tượng.

## 7. Cái gì chạy thật, cái gì mô phỏng
Để dòng chữ nhỏ **"Bản mẫu, dịch vụ VNPT được mô phỏng"** ở mọi cảnh có eKYC, SmartBot, SmartVoice hoặc OTP.

| Phần | MVP (`../mvp/`) | Demo web (`#/demo`) |
|---|---|---|
| Chấm nhịp PIN, đáp án và nhịp gõ | **Chạy thật** | Quyết định soạn sẵn |
| Chọn bước kiểm tra, hồ sơ nhân viên | **Chạy thật** | Soạn sẵn |
| Quét mặt, eKYC, SmartBot, OTP | Mô phỏng | Mô phỏng |
| Tín hiệu cuộc gọi, điều khiển từ xa | Công tắc bật tay | Soạn sẵn |

Ngưỡng nhịp gõ của câu trả lời và câu chép lấy từ dữ liệu gõ tiếng Anh, chưa chỉnh cho tiếng Việt. Khi quay MVP, kết quả bước này có thể không như kịch bản: quay lại nhiều lần được, nhưng không trình bày như một phép đo.

## 8. Quay bằng gì
**Demo web: hình đẹp, ổn định, đủ các cảnh trừ cảnh 3.** Mở, chọn VI ở góc phải, bấm từng bước.

| Cảnh | Địa chỉ |
|---|---|
| 1, 2, 2b | `#/demo?story=stolen` |
| 3 | MVP: trượt mặt 3 lần, bấm "Bot nhập PIN đúng". Demo web chưa có cảnh này |
| 3b | `#/demo?story=remote` |
| 4 | `#/demo?story=coached` |
| Chạy riêng từng ca | `#/demo` |

Chạy trên máy để chắc chắn là bản mới:

```bash
cd web && npm install && npm run dev
```

**MVP: để chứng minh lõi chấm nhịp chạy thật**, có cả màn hình nhân viên. Nên quay ít nhất một đoạn: chủ nhập PIN, rồi người khác nhập cùng PIN trên cùng máy.

```bash
cd contests/vnpt-ai-hackathon/mvp && TELLER_STAFF_KEY=choose-one PYTHONPATH=../../../backend uv run uvicorn teller.app:app --port 8100
```

Mở http://localhost:8100. Quay camera bằng điện thoại thì cần HTTPS.

Số tiền trong cảnh 4: demo web dùng 9 triệu, hồ sơ dùng 48 triệu. Demo để dưới 10 triệu vì trên mức đó ví phải quét mặt theo quy định, mà demo không diễn bước ấy. Lời dẫn cứ nói theo số đang hiện trên màn hình.

## 9. Còn thiếu
- [ ] Ảnh chụp app VNPT Money thật: quét mặt trượt 3 lần, rồi chuyển một khoản nhỏ. Chưa có ảnh này thì **đừng nói chắc** rằng ứng dụng thật chuyển sang hỏi PIN; nói "khi quét mặt không được và ứng dụng hỏi mã PIN".
- [x] Ảnh và vai trò của Son T. Nguyen (UI/UX).
- [ ] Thời lượng tối đa của video: tài liệu cuộc thi đội có không ghi (video là phần không bắt buộc). Xem lại trên trang cuộc thi.
