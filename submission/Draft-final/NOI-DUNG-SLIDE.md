# Innate: bản nháp deck chung kết (10 trang)

File trong thư mục này:

- `Innate-slides-draft.pptx`: bản để sửa. Có speaker notes tiếng Việt, mốc thời gian ở đầu mỗi note, tổng **10:00**.
- `Innate-slides-draft.pdf`: bản xem nhanh.

Đây là **bản thử**. Deck chính thức `submission/Final/Innate-slides-final.{pptx,pdf}` vẫn giữ nguyên. Cần cài font Sora và Manrope (`tools/fonts/`) trước khi mở hoặc xuất PDF.

---

## Audit: vì sao dựng lại

| Vấn đề ở bản trước | Sửa thế nào |
|---|---|
| 11 trang: bìa, 9 trang nội dung, trang cảm ơn | Bỏ trang demo riêng, còn **10 trang**. Demo làm trên điện thoại thật khi trang cảm ơn (có QR, thành viên) đang chiếu |
| Demo nằm ở trang 5, trong khi hướng dẫn của ban tổ chức (8/12) muốn **kết thúc bằng live demo** | Demo chuyển xuống cuối, khi trang 10 đang chiếu |
| Slide ghi "no digits" / "no digits sent" là **sai**: payload thật có `key` (nhãn phím) và `key_cx/key_cy` | Đã bỏ. Trang 5 ghi đúng payload |
| Trang kiến trúc toàn hộp to, trống, không thấy kỹ thuật | Vẽ lại: request/response thật, 7 bước trong `/score` theo tên hàm, bảng Postgres, file mô hình |
| Trang MoMo lặp lại Allow / Ask again / Hold, chưa rõ cắm vào đâu | Vẽ lại: luồng chuyển tiền của MoMo, chỉ rõ chỗ Innate cắm vào, bảng hạn chế → bước tiếp, lộ trình |
| Giám khảo nhầm: sao không dùng Face ID luôn? Innate chạy lúc nào? (góp ý số 1 của mentor) | Trang 3 có khối **"When Innate runs"** và **"Who it stops · on the owner's phone"** |
| Ban tổ chức yêu cầu phần thử thách kỹ thuật và đánh đổi, bản trước không có | Trang 7: bảng so sánh thị trường + **5 thử thách kỹ thuật → cách giải** |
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
| 4 | Solution (product + technical) | 03 Signals & flow | 0:50 |
| 5 | Architecture, data flow, design choices | 04 Architecture & data flow | 0:50 |
| 6 | AI application | 05 AI | 0:50 |
| 7 | Innovation & engineering challenges | 06 Innovation & challenges | 0:50 |
| 8 | Evaluation & feasibility | 07 Evaluation & feasibility | 0:50 |
| 9 | Future work + giá trị cho MoMo (dự định) | 08 Future work · planned | 0:50 |
| 10 | Live demo & Q&A | Thank you (demo trên điện thoại thật) | 3:00 |

---

## Từng trang

### 1. Bìa
- Bìa chính thức, giữ nguyên. Tagline: "Silent human verification for every transfer".
- **Khi nói:** quét mặt không nhận thì ai cũng gõ 6 số. Innate kiểm tra cách gõ, không phải cái người dùng biết.

### 2. 01 Problem: "The PIN is correct. Who entered it?"
- **Trên slide:**
  - Ba điện thoại: Face ID → không nhận → PIN.
  - Vụ 31,73 triệu (10 giao dịch trong 58 phút; Bản án 143/2025/HS-ST, TAND Khu vực 5, TP.HCM).
  - Vụ VNeID giả: hơn 160 tỷ, gần 400 nạn nhân (VTV, 15/09/2025).
- **Khi nói:** máy là của nạn nhân, mật khẩu đúng, chỉ người gõ là sai.
- **Đừng nói:** tên người, mật khẩu; Innate đã chặn được hai vụ này.

### 3. 02 Solution: "When Face ID fails, Innate checks the PIN"
- **Trên slide:**
  - Chồng lớp: Touch screen → Wallet app → Innate → Money transfer; Allow / Ask again / Hold theo ngưỡng.
  - **When Innate runs:** Face ID qua → không cần PIN; Face ID hỏng hoặc tắt → PIN + Innate; giao dịch không cần quét mặt → PIN + Innate.
  - **Who it stops (trên máy của chủ):** người khác biết PIN ✓; malware gõ hộ ✓; kẻ dùng máy khác thì để device binding của ví lo.
- **Đừng nói:** con số hạn mức bắt buộc quét mặt (chưa kiểm chứng cho ví điện tử).

### 4. 03 Signals & flow: "Your taps decide the next step"
- **Trên slide:**
  - Bàn phím một lần gõ thật.
  - **24 con số:** 6 thời gian giữ phím, 5 khoảng giữa hai lần chạm, 12 độ lệch điểm chạm (x, y), 1 tổng thời gian.
  - Luồng 1-2-3: PIN → Allow / Ask again / Hold → nếu Ask again thì chép một câu tiếng Anh → Allow hoặc Hold.
- **Khi nói:** **không đo lực nhấn**. "Lệch trái/phải" là **vị trí** ngón tay, không phải lực.

### 5. 04 Architecture & data flow: "From six taps to a decision in ~4 ms"
- **Trên slide:**
  - **Request** `POST /v1/sessions`: `pin_taps × 6` (key, t_down, t_up, x, y, key_cx, key_cy), `fields` (t, kind, n: không có chữ), `recipient_is_new`, `amount`.
  - **7 bước trong `POST /v1/sessions/{id}/score`:** `features.extract` (24 số PIN + 32 số phiên) → `human.score` (luật + LightGBM → h) → `replay.is_replay` (gần một phiên cũ thì h ≤ 0.1) → `owner.score` (LightGBM trên |z| → o) → `fusion.fuse` (rủi ro 0–1 → action) → `explain` (mẫu câu, không LLM) → `owner.update` (chỉ sau một lần Allow chắc chắn, có giới hạn trôi).
  - **Response:** `action`, `risk_score`, `reasons`.
  - **Postgres (Neon):** users (template), accounts, sessions, pin_guard, phrase_typing, challenge_nonces. **Mô hình nạp sẵn trong bộ nhớ:** `human_lgbm.txt`, `owner_lgbm.txt`, đọc bằng Python thuần.
  - **Lựa chọn thiết kế:** LightGBM (nhanh trên CPU, 0,4 MB) · bộ đọc cây tự viết (Vercel thiếu libgomp) · luật + ML (lý do đọc được) · không lưu chữ gõ · API không giữ trạng thái (trạng thái nằm trong Postgres).
- **Nếu hỏi:** app thử có gửi nhãn phím. Toạ độ cũng đủ suy ra phím, nên SDK thật phải mã hoá đường truyền và chạy trong hạ tầng của ví.

### 6. 05 AI: "Two models and a profile that adapts"
- **Trên slide:**
  - Ba câu hỏi: người hay bot (LightGBM, 32 đặc trưng), có phải phát lại (so khoảng cách), có đúng chủ (LightGBM, 24 đặc trưng) → điểm rủi ro → kết quả.
  - Học theo thời gian: 59% → 80% (10 lần đăng ký + 20 lần dùng); biểu đồ 38 → 92% theo số mẫu.
- **Đừng nói:** "sau 100 lần chuyển thì đạt 92%". Trục ngang là **số lần đăng ký**, đo trên **bàn phím máy tính (CMU)**.

### 7. 06 Innovation & challenges: "What is new, and what was hard"
- **Trên slide:** bảng so sánh BioCatch / BehavioSec / TypingDNA / Innate và 5 thử thách kỹ thuật:
  1. LightGBM không chạy được trên Vercel → tự viết bộ đọc cây, kết quả lệch dưới 1e-9.
  2. Chỉ có 5–10 lần nhập lúc cài đặt → thống kê dân số (population prior) bù chỗ thiếu.
  3. Không có dữ liệu gõ tiếng Việt → dùng câu tiếng Anh, dựa trên dữ liệu Aalto.
  4. Lực nhấn trên điện thoại không tin được → chỉ dùng thời gian và vị trí chạm.
  5. Mô hình sâu cần GPU và torch → bản chạy thật dùng LightGBM, mô hình sâu để ở phần nghiên cứu.
- **Đừng nói:** "đối thủ không có". Ô trống nghĩa là không tìm thấy trong tài liệu công khai.

### 8. 07 Evaluation & feasibility: "Tested on PIN entries from 97 people"
- **Trên slide:**
  - 89/100 lần chủ máy không bị hỏi · 27/100 người lạ có PIN vẫn lọt · 100% bot đơn giản bị giữ.
  - Tấn công khó: 89% / 43% / 18%.
  - Chi phí: 3,7 ms, khoảng 1,6 CPU-giờ cho 1 triệu giao dịch, không cần GPU.
  - Chưa đo: người lạ trên chính máy chủ, malware thật, tải thật.

### 9. 08 Future work · planned: "Next: inside MoMo's transfer flow"
- **Trên slide:**
  - Luồng của MoMo: Recipient, amount → Face ID (qua thì chuyển) → **PIN pad (SDK Innate đọc nhịp chạm)** → **MoMo risk engine (điểm Innate là một đầu vào)**. Chỗ Innate cắm vào: SDK native + dịch vụ chấm điểm trong hạ tầng MoMo, dữ liệu ở Việt Nam.
  - **Hạn chế hôm nay → bước tiếp:**
    - web app → SDK Kotlin/Swift;
    - dữ liệu công khai cấm thương mại → dữ liệu MoMo có đồng ý, huấn luyện lại;
    - người lạ thử trên máy khác → thử trên chính máy chủ;
    - bot tự sinh → malware thật và bot accessibility;
    - bot biết nhịp chủ, chặn 18% → thêm tín hiệu thiết bị và phiên;
    - câu tiếng Anh → tiếng Việt Telex/VNI khi có dữ liệu.
  - **Lộ trình:** Shadow (chỉ ghi log, 4–8 tuần) → Recalibrate → A/B 1–5% → Expand. Theo dõi số lần phải quét mặt thêm, số vụ gian lận bắt được, số cuộc gọi hỗ trợ.
- **Khi nói:** đây là **kế hoạch, chưa làm**. Thông tin về app MoMo là hiểu biết của nhóm, chưa kiểm chứng.

### 10. Thank you (trang kết chính thức) + live demo
- **Trên slide:** 3 thành viên, QR, mốc 10 ngày, 250+ commit, 114 test.
- **Kịch bản demo (2:30), trên điện thoại thật:**
  1. Chủ máy chuyển 500k cho người đã lưu → Allow.
  2. Bấm "Giả lập bot tấn công" → Hold.
  3. Đưa máy cho giám khảo gõ cùng PIN.
- **Nói trước khi demo:** đây là xác suất, người lạ vẫn có thể lọt (khoảng 27/100). Nếu chính chủ bị hỏi lại thì chép câu là xong, đúng thiết kế.
- Có video dự phòng. Không hardcode kết quả.

---

## Chuẩn bị Q&A

- **Phải gõ câu nhiều quá?** Khoảng 11/100 lần chủ máy bị hỏi thêm (khoảng 1/100 bị giữ luôn). Hồ sơ học thêm thì số lần bị hỏi giảm. Với MoMo, Ask again có thể là quét mặt.
- **Ngưỡng lấy từ đâu?** Đo trên 97 người StrokePIN, kiểm chéo 5 lần, chia theo người. Ngưỡng của bước câu lấy từ dữ liệu Aalto.
- **Malware bắt chước người?** Bot có nhịp giống người bị chặn 89%. Bot biết nhịp của chủ chỉ bị chặn 18%: nói thẳng.
- **Vì sao không dùng deep learning?** Trên CPU cần chạy dưới 5 ms và không gửi dữ liệu ra ngoài. Mô hình sâu (E32) tốt hơn trong nghiên cứu nhưng chưa có đường chạy không cần torch.
- **Hai mô hình huấn luyện thế nào?** LightGBM 200 cây. Mô hình người/bot: người thật StrokePIN so với 4 loại bot của nhóm. Mô hình chủ máy: cùng PIN, chủ so với người khác.
