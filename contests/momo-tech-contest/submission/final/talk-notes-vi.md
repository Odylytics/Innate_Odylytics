# Innate: deck chung kết (10 trang)

File trong thư mục này:

- `Innate-slides-final-v2.{pptx,pdf}`: bản sửa cuối cùng trong repo (09/12, 22:51; đổi luồng chuyển tiền và logo ở chân trang).
- `Innate-slides-final.pptx`: bản 09/12 buổi sáng, ghi chú dưới đây viết theo bản này. Có speaker notes tiếng Việt, mốc thời gian ở đầu mỗi note, tổng **10:00**.
- `Innate-slides-final.pdf`: xuất từ PPTX.
- `Innate-product-guide.pdf`, `Innate-product-guide-and-integration.pdf`: tờ hướng dẫn sản phẩm, bản sau có thêm trang tích hợp.

Các deck cũ (bản final trước, Draft-old, bản vòng 1 `submission/Slide/`) đã xoá, còn trong lịch sử git. Cần cài font Sora và Manrope (`tools/fonts/`) trước khi mở hoặc xuất PDF.

---

## Audit: vì sao dựng lại

| Vấn đề ở bản trước | Sửa thế nào |
|---|---|
| 11 trang: bìa, 9 trang nội dung, trang cảm ơn | Bỏ trang demo riêng, còn **10 trang**. Demo làm trên điện thoại thật khi trang cảm ơn (có QR, thành viên) đang chiếu |
| Demo nằm ở trang 5, trong khi hướng dẫn của ban tổ chức (8/12) muốn **kết thúc bằng live demo** | Demo chuyển xuống cuối, khi trang 10 đang chiếu. **Đổi lại (08/12):** demo ngay ở trang 4 Signals & flow, vừa giải thích luồng vừa làm thật; trang 10 chỉ còn lời kết |
| Slide ghi "no digits" / "no digits sent" là **sai**: payload thật có `key` (nhãn phím) và `key_cx/key_cy` | Đã bỏ. Trang 5 ghi đúng payload |
| Trang kiến trúc toàn hộp to, trống, không thấy kỹ thuật | Vẽ lại gọn: app gửi gì / nhận gì, 4 việc trong API, Postgres, 2 mô hình trong bộ nhớ (chi tiết hàm để dành cho Q&A) |
| Trang MoMo lặp lại Allow / Ask again / Hold, chưa rõ cắm vào đâu | Vẽ lại: luồng chuyển tiền của MoMo, chỉ rõ chỗ Innate cắm vào, bảng hạn chế → bước tiếp, lộ trình |
| Giám khảo nhầm: sao không dùng Face ID luôn? Innate chạy lúc nào? (góp ý số 1 của mentor) | Trang 3 có khối **"When Innate runs"** và **"Who it stops · on the owner's phone"** |
| Ban tổ chức yêu cầu phần thử thách kỹ thuật và đánh đổi, bản trước không có | Trang 7: bảng so sánh thị trường + **4 thử thách kỹ thuật → cách giải** |
| Đặc trưng hành vi chỉ liệt kê 3 loại | Trang 4: **24 con số mỗi lần gõ** (6 giữ phím, 5 khoảng cách, 12 độ lệch x/y, 1 tổng thời gian) |
| Lựa chọn thiết kế chỉ có từ khoá, không có lý do | Trang 5: mỗi lựa chọn kèm một lý do |
| Chưa phân biệt cái đã làm với cái dự định (ban tổ chức yêu cầu) | Trang 9 ghi **"INTO MOMO · PLANNED"** |
| Hai màu xanh lá và đỏ lệch design kit | Đổi về Living Jade / Alert Coral của kit |
| Tổng thời gian nói khoảng 12:25 | Notes mới: **10:00**, trong đó demo 2:30 |

**Hai mốc thời gian khác nhau:** hướng dẫn của ban tổ chức ghi **15 phút** cho phần trình bày và demo, mentor nói 10 phút. Deck này canh 10 phút. Nếu được 15 phút thì dành thêm thời gian cho demo và Q&A, không thêm slide.

---

## Dàn 10 trang (bám theo hướng dẫn của ban tổ chức)

| # | Mục của ban tổ chức | Trang | Thời gian |
|---|---|---|---|
| 1 | Project Introduction | Bìa | 0:20 |
| 2 | Problem | 01 Problem | 0:50 |
| 3 | Solution overview | 02 Solution: khi nào Innate chạy | 0:50 |
| 4 | Solution (product + technical) + **live demo** | 03 Signals & flow | 3:20 (0:50 + demo 2:30) |
| 5 | Architecture, data flow, design choices | 04 Architecture & data flow | 0:50 |
| 6 | AI application | 05 AI | 0:50 |
| 7 | Innovation & engineering challenges | 06 Innovation & challenges | 0:50 |
| 8 | Evaluation & feasibility | 07 Evaluation & feasibility | 0:50 |
| 9 | Future work + giá trị cho MoMo (dự định) | 08 Future work · planned | 0:50 |
| 10 | Kết & Q&A | Thank you | 0:30 |

---

## Từng trang

### 1. Bìa
- Bìa chính thức, giữ nguyên. Tagline: "Silent human verification for every transfer".
- **Khi nói:** quét mặt không nhận thì ai cũng gõ 6 số. Innate kiểm tra cách gõ, không phải cái người dùng biết.

### 2. 01 Problem: "The PIN is correct. Who entered it?"
- **Trên slide:**
  - Ba điện thoại trên nền trắng (không bọc khối đen): Face ID → không nhận → PIN.
  - Vụ 31,73 triệu (10 giao dịch trong 58 phút; Bản án 143/2025/HS-ST, TAND Khu vực 5, TP.HCM).
  - Vụ VNeID giả: hơn 160 tỷ, gần 400 nạn nhân (VTV, 15/09/2025).
- **Khi nói:** máy là của nạn nhân, mật khẩu đúng, chỉ người gõ là sai.
- **Đừng nói:** tên người, mật khẩu; Innate đã chặn được hai vụ này.

### 3. 02 Solution: "When Face ID fails, Innate checks the PIN"
- **Trên slide:**
  - Chồng lớp: Touch screen → Wallet app → Innate → Money transfer (ngưỡng Allow / Ask again / Hold nằm ở trang 5).
  - **When Innate runs:** Face ID qua → không cần PIN; Face ID hỏng hoặc tắt → PIN + Innate; giao dịch nhỏ (Small transfer, không cần quét mặt) → PIN + Innate.
  - **Who it stops (trên máy của chủ):** người khác biết PIN ✓; bot gõ hộ ✓ (đo bằng bot của nhóm, chưa thử malware thật); kẻ dùng máy khác thì để device binding của ví lo.
- **Đừng nói:** con số hạn mức bắt buộc quét mặt. Với ví điện tử, mức này nằm trong Thông tư 40/2024/TT-NHNN, đã sửa bởi Thông tư 41/2025 và 22/2026; báo chí hay nhắc mốc 10 triệu/giao dịch, 20 triệu/ngày (Quyết định 2345 cho ngân hàng). Nếu bị hỏi: "quét mặt bắt buộc trên một ngưỡng do NHNN quy định; dưới ngưỡng, hoặc khi quét mặt hỏng, người dùng nhập PIN, và đó là chỗ Innate làm việc". Chưa đối chiếu văn bản gốc.

### 4. 03 Signals & flow: "Your taps decide the next step"
- **Trên slide:**
  - Bàn phím một lần gõ thật.
  - **24 con số:** 6 thời gian giữ phím, 5 khoảng giữa hai lần chạm, 12 độ lệch điểm chạm (x, y), 1 tổng thời gian.
  - Luồng 1-2-3: PIN → Allow / Ask again / Hold → nếu Ask again thì chép một câu tiếng Anh → Allow hoặc Hold.
- **Khi nói:** **không đo lực nhấn**. "Lệch trái/phải" là **vị trí** ngón tay, không phải lực.
- **Live demo ngay tại trang này (2:30), trên điện thoại thật:**
  1. Chủ máy chuyển 500k cho người đã lưu → Allow.
  2. Bấm "Giả lập bot tấn công" → Hold.
  3. Đưa máy cho giám khảo gõ cùng PIN.
- **Nói trước khi demo:** đây là xác suất, người lạ vẫn có thể lọt (khoảng 17/100 ở ngưỡng A 0,25; app chạy thật ở 0,35 + gates: 27/100). Nếu chính chủ bị hỏi lại thì chép câu là xong, đúng thiết kế.
- Có video dự phòng. Không hardcode kết quả.

### 5. 04 Architecture & data flow: "From six taps to a decision in ~4 ms"
- **Trên slide (đã rút gọn):**
  - **Phone app:** gửi 6 lần chạm (thời gian + vị trí), nhận lại quyết định + lý do.
  - **Innate API (FastAPI, chỉ CPU), 4 việc:** Extract (24 con số mỗi lần nhập PIN) → Check (bot? phát lại? đúng chủ? 2 LightGBM + khoảng cách) → Fuse (một điểm rủi ro 0–1) → Explain & learn (lý do; hồ sơ chỉ cập nhật sau một lần Allow chắc chắn).
  - **Postgres:** hồ sơ, phiên, lịch sử để bắt phát lại. **2 mô hình trong bộ nhớ:** 0,4 MB, nạp một lần.
  - **Lựa chọn thiết kế:** LightGBM (nhanh trên CPU, 0,4 MB) · bộ đọc cây tự viết (Vercel thiếu libgomp) · luật + ML (lý do đọc được) · không lưu chữ gõ · API không giữ trạng thái (trạng thái nằm trong Postgres).
- **Nếu hỏi chi tiết:** `POST /v1/sessions` gửi `pin_taps × 6` (key, t_down, t_up, x, y, key_cx, key_cy), `fields` (t, kind, n: không có chữ), `recipient_is_new`, `amount`. `POST /v1/sessions/{id}/score` chạy `features.extract` → `human.score` → `replay.is_replay` → `owner.score` → `fusion.fuse` → `explain` → `owner.update`. Trung vị 3,7 ms.
- **Nếu hỏi:** app thử có gửi nhãn phím. Toạ độ cũng đủ suy ra phím, nên SDK thật phải mã hoá đường truyền và chạy trong hạ tầng của ví.

### 6. 05 AI: "Two models and a profile that adapts"
- **Trên slide:**
  - Ba câu hỏi: người hay bot (LightGBM, 32 đặc trưng), có phải phát lại (so khoảng cách), có đúng chủ (LightGBM, 24 đặc trưng) → điểm rủi ro → kết quả.
  - LightGBM tự huấn luyện: 97 người, 200 cây mỗi mô hình, không cần thư viện ML khi chạy; 89% → 17% người lạ biết PIN lọt qua, trước và sau khi bật hai mô hình (E29b → E29, ngưỡng A 0,25).
  - Học theo thời gian: 59% → 80% (10 lần đăng ký + 20 lần dùng); biểu đồ 38 → 92% theo số mẫu.
- **Đừng nói:** "sau 100 lần chuyển thì đạt 92%". Trục ngang là **số lần đăng ký**, đo trên **bàn phím máy tính (CMU)**.

### 7. 06 Innovation & challenges: "What is new, and what was hard"
- **Bảng so sánh** BioCatch / BehavioSec / TypingDNA / Innate, 4 tiêu chí chọn để làm nổi điểm mạnh của Innate:
  1. Kiểm tra hành vi, không chỉ PIN: cả bốn đều có.
  2. Làm riêng cho bước nhập PIN: ba bên kia một phần, Innate có.
  3. Chốt chặn khi Face ID hỏng: chỉ Innate.
  4. Mã nguồn mở, test ai cũng chạy lại được: chỉ Innate.
- **4 thử thách (Challenge → What we do), nói theo góc người dùng, không sa vào kỹ thuật:**
  1. False alarms on owner → more data: chủ máy vẫn có lúc bị hỏi lại nhầm (E29, ngưỡng A 0,25: ~23/100 lần); muốn chính xác hơn cần thêm dữ liệu thật để căn ngưỡng.
  2. PIN-knowers slip by → typing check: 17/100 người lạ biết PIN vẫn lọt; ai bị nghi phải gõ lại một câu ngắn.
  3. New user, few taps → crowd baseline: người mới chỉ có 5–10 lần nhập; dùng thống kê của nhiều người (population prior) bù chỗ thiếu.
  4. No real wallet data → consented trial: mới đo trên dữ liệu nghiên cứu công khai; đang thu dữ liệu có đồng ý qua trang Try it.
- **Đừng nói:** "đối thủ không có". Ô trống nghĩa là không tìm thấy trong tài liệu công khai.

### 8. 07 Evaluation & feasibility: "Tested on PIN entries from 97 people"
- **Trên slide:**
  - Tất cả ở ngưỡng A 0,25 (E29, người nhận quen, không gates). 77% lần chủ máy không bị hỏi (phần còn lại chủ yếu chỉ gõ một câu ngắn) · 83% người lạ có PIN bị chặn (hỏi lại hoặc giữ) · 100% bot đơn giản bị giữ (nhịp đều, nhịp có nhiễu, phát lại sai lệch ≤10%).
  - Tấn công khó: bot nhịp giống người bị chặn 98%, replay ±15% bị chặn 51% (bot biết nhịp của chủ: 23%, nằm ở trang 9).
  - Chi phí: 3,7 ms, khoảng 1,6 CPU-giờ cho 1 triệu giao dịch, không cần GPU.
- **Nếu hỏi (không có trên slide):** chưa đo người lạ trên chính máy chủ, malware thật, tải thật; trang 9 ghi là bước tiếp theo.

### 9. 08 Future work · planned: "Next: inside MoMo's transfer flow"
- **Trên slide:**
  - Luồng của MoMo: Recipient, amount → Face ID (qua thì chuyển) → **PIN pad (SDK Innate đọc nhịp chạm)** → **MoMo risk engine (điểm Innate là một đầu vào)**. Chỗ Innate cắm vào: SDK native + dịch vụ chấm điểm trong hạ tầng MoMo, dữ liệu ở Việt Nam.
  - **Next steps (4 thẻ, mỗi thẻ ghi hôm nay đang ở đâu):**
    - Native SDK on the PIN pad (hôm nay: app web của nhóm);
    - Retrain on consented data (hôm nay: dữ liệu công khai, cấm thương mại);
    - Real malware, own phone (hôm nay: bot của nhóm, người lạ thử trên máy khác);
    - Stop rhythm-aware bots (hôm nay: chặn 23%).
  - **Lộ trình:** Shadow (chỉ ghi log, 4–8 tuần) → Recalibrate → A/B 1–5% → Expand. Theo dõi số lần phải quét mặt thêm, số vụ gian lận bắt được, số cuộc gọi hỗ trợ.
- **Khi nói:** đây là **kế hoạch, chưa làm**. Thông tin về app MoMo là hiểu biết của nhóm, chưa kiểm chứng.

### 10. Thank you (trang kết chính thức)
- **Trên slide:** 3 thành viên, QR, mốc 10 ngày, 250+ commit, 114 test.
- **Khi nói (0:30):** giới thiệu đội, mời hội đồng quét mã tự thử và thử phá, cảm ơn, mời hỏi. Demo đã làm ở trang 4.

---

## Chuẩn bị Q&A

- **Phải gõ câu nhiều quá?** Ở ngưỡng A 0,25: khoảng 22/100 lần chủ máy bị hỏi thêm, 1/100 bị giữ luôn (app chạy thật ở 0,35 + gates: 11/100). Hồ sơ học thêm thì số lần bị hỏi giảm. Với MoMo, Ask again có thể là quét mặt.
- **Ngưỡng lấy từ đâu?** Đo trên 97 người StrokePIN, kiểm chéo 5 lần, chia theo người. Ngưỡng của bước câu lấy từ dữ liệu Aalto.
- **Malware bắt chước người?** Bot có nhịp giống người bị chặn 98%. Bot biết nhịp của chủ chỉ bị chặn 23%: nói thẳng.
- **Vì sao không dùng deep learning?** Trên CPU cần chạy dưới 5 ms và không gửi dữ liệu ra ngoài. Mô hình sâu (E32) tốt hơn trong nghiên cứu nhưng chưa có đường chạy không cần torch.
- **Hai mô hình huấn luyện thế nào?** LightGBM 200 cây. Mô hình người/bot: người thật StrokePIN so với 4 loại bot của nhóm. Mô hình chủ máy: cùng PIN, chủ so với người khác.


## Đối chiếu góp ý mentor (09/12)

| Góp ý | Ở đâu trong deck |
|---|---|
| Innate nằm ở bước nào so với Face ID | Trang 3 "When Innate runs" + trang 9 luồng chuyển tiền |
| Thấy full luồng xử lý (người nhận mới, số tiền, hành vi PIN) | Trang 4 user flow 1-2-3, trang 6 trọng số 40/35/15/10 |
| Học theo thời gian, có biểu đồ | Trang 6: 38 → 92%, 59 → 80% |
| Hỏi lại có bất tiện không | Trang 8: 77/100 không bị hỏi, phần còn lại chủ yếu một câu ngắn; trang 6: giảm dần khi hồ sơ học |
| Liệt kê yếu tố hành vi (điểm chạm, lệch trái phải, tốc độ) | Trang 4: 24 con số; nói rõ là vị trí, không phải lực |
| Cite các nghiên cứu | Dòng Sources ở trang 2-9; Aalto (Palin et al., 2019) ở trang 4 |
| Thuật toán mượt hơn, deep learning | Trang 7, thử thách 4 |
