# Innate: bản nháp deck chung kết (11 trang)

File trong thư mục này:

- `Innate-slides-draft.pptx`: bản để sửa (có speaker notes tiếng Việt, mốc thời gian ở đầu mỗi note).
- `Innate-slides-draft.pdf`: bản xem nhanh.

Đây là **bản thử**. Deck chính thức `submission/Final/Innate-slides-final.{pptx,pdf}` vẫn giữ nguyên. Cần font Sora và Manrope (`tools/fonts/`) khi mở hoặc xuất PDF, nếu không PowerPoint sẽ thay bằng Calibri.

Ghi chú này dùng để viết script thuyết trình và chuẩn bị Q&A. Mỗi trang có: **Trên slide** (nội dung), **Khi nói** (ý chính) và **Đừng nói** (những câu dễ bị bắt lỗi).

---

## Quy ước chung

- **Ba kết quả:** Allow (xanh) / Ask again (vàng) / Hold (đỏ). Màu nào cũng chỉ mang đúng một nghĩa đó trên cả bộ slide.
- **Ask again** = chép **một câu tiếng Anh ngắn** (trên app thử của nhóm). Trong đề xuất cho MoMo: quét mặt **hoặc** một câu.
- **Ngưỡng:** điểm rủi ro dưới 0.35 là Allow, 0.35 đến 0.55 là Ask again, trên 0.55 là Hold.
- **Nguồn:** mỗi trang có một dòng "Sources:" in nghiêng ở chân trang (tác giả, nơi đăng, năm).
- **Ít chữ:** chữ xám đã bỏ gần hết, chỉ giữ từ khoá. Phần giải thích nằm trong speaker notes.

---

## 1. Bìa

- **Trên slide:** bìa chính thức, giữ nguyên.
- **Khi nói:** "Chúng em là Odylytics. Innate chấm điểm rủi ro từ cách người ta nhập PIN."

## 2. 01 Problem: "The PIN is correct. Who entered it?"

- **Trên slide:**
  - Bên trái là ba điện thoại: Face ID → không nhận → PIN thay thế. Trên bàn phím PIN, điểm chạm lệch khỏi tâm phím mỗi lần một kiểu.
  - Thẻ 1: **VND 31.73 million**, 10 giao dịch trong 58 phút (23:49 → 00:47), cột đỏ là số tiền từng lần chuyển. Nguồn: Bản án 143/2025/HS-ST, TAND Khu vực 5, TP.HCM, 31/10/2025.
  - Thẻ 2: **Over VND 160 billion**, app VNeID giả, gần 400 nạn nhân (VTV, 15/09/2025).
- **Khi nói:** quét mặt không được (tối, khẩu trang, góc nghiêng) thì ai cũng gõ 6 số, và không ai hỏi ai gõ. Một vụ người dùng chung máy, một vụ phần mềm điều khiển máy.
- **Đừng nói:**
  - Khoản chuyển lớn bắt buộc quét mặt cũng rơi về PIN (chưa kiểm chứng).
  - Innate đã chặn được hai vụ này.
  - Tên người trong vụ án, cách họ quen nhau, mật khẩu.

## 3. 02 Solution: "Innate adds a risk signal at PIN entry"

- **Trên slide:**
  - Chồng lớp: Touch screen → Wallet app → **Innate** → Money transfer.
  - Bên trái là ba loại dữ liệu: thời gian giữ phím, khoảng cách giữa hai lần chạm, vị trí ngón tay chạm.
  - Hồ sơ của chủ máy: 5–10 lần nhập PIN, cộng 3 câu tiếng Anh.
  - Điểm rủi ro 0–1: **0.40** bot hoặc phát lại, **0.35** không khớp chủ, **0.15** người nhận mới, **0.10** số tiền bất thường.
  - Rào chắn: human < 0.3 → Hold; human < 0.5 hoặc owner < 0.5 → ít nhất Ask again.
- **Khi nói:** ví vẫn kiểm PIN như cũ. Innate chỉ chấm và khuyến nghị, **ví quyết định**. Rào chắn chỉ nâng mức, không bao giờ hạ.

## 4. 03 Signals: "Your taps decide the next step"

- **Trên slide:**
  - Bên trái là một lần gõ thật 147258 (StrokePIN): vòng to = giữ lâu, đường chấm = thời gian chuyển phím (ms), chấm trắng = điểm chạm.
  - Bên phải là luồng người dùng:
    1. Nhập PIN, Innate chấm.
    2. Allow (chủ máy) / Ask again (chưa chắc) / Hold (bot).
    3. Nếu Ask again: gõ một câu tiếng Anh ngắn → Allow nếu nhịp gõ khớp, Hold nếu lệch.
- **Khi nói:** đây là "full luồng xử lý" mà mentor yêu cầu. Vị trí chạm trên hình là **vẽ minh hoạ**, chỉ số ms là số thật.
- **Nếu bị hỏi:**
  - Bước gõ câu đo trên dữ liệu Aalto: chủ máy bị từ chối khoảng 10%, người khác lọt khoảng 34%.
  - Người khác biết PIN cũng có thể bị Hold ngay, không chỉ bot.
  - Chúng em **không đo lực nhấn**. "Lệch trái/phải" là **vị trí** ngón tay so với tâm phím, không phải lực.

## 5. 04 Live demo: "One PIN, three attempts"

- **Trên slide:** ba điện thoại: chủ máy → Allow, bot giả lập → Hold, đồng đội biết PIN → Ask again (chép câu).
- **Khi nói:**
  - Chủ máy chuyển 500k cho người đã lưu.
  - Bấm "Giả lập bot tấn công".
  - Đưa máy cho đồng đội.
  - **Nói trước** rằng kết quả là xác suất: người khác vẫn lọt khoảng 27/100. Có video dự phòng.

## 6. 05 Innovation: "When Face ID fails, typing still checks"

- **Trên slide:**
  - Bảng so sánh BioCatch / BehavioSec / TypingDNA / Innate. Innate có chấm xanh ở 5 dòng: nhìn hành vi; tập trung bước xác nhận PIN; là lớp dự phòng khi Face ID hỏng; mã nguồn đọc được và tự host; số đo ai cũng chạy lại được.
  - Khối tối: Face ID **FAILS** → PIN **WEAK** (đoán được, nhìn trộm được) → Innate **CHECKS** (xem cách gõ).
- **Khi nói:** điểm lạ của Innate là chặn ở **phễu cuối**, khi quét mặt không dùng được. Chủ máy gõ khớp thì không phải thêm bước nào.
- **Đừng nói:** "đối thủ không có". Ô trống nghĩa là **không tìm thấy trong tài liệu công khai**. Dữ liệu lấy từ tài liệu của hãng và trang bên thứ ba (BehavioSec), đọc qua kết quả tìm kiếm.
- **Nếu hỏi hạn chế:** chưa có SDK native, chưa chạy thật ở quy mô lớn (hai dòng này đã bỏ khỏi slide).

## 7. 06 Architecture: "Small, auditable, runs on a CPU"

- **Trên slide:**
  - Phone (web app) → Innate API (FastAPI trên Vercel): Features → 3 checks → Fusion → Reasons → Postgres (profiles, sessions).
  - Năm lựa chọn thiết kế: dưới 0.4 MB, bộ đọc cây tự viết, luật kiểm tra được, không lưu chữ gõ, khoá phía server.
- **Khi nói:** điện thoại chỉ gửi thời gian và vị trí chạm. Không có LLM trên đường quyết định.
- **Nếu hỏi về PIN:** trang thử nghiệm `#/try` lưu PIN dùng một lần do người thử tự tạo. Trong sản phẩm thật, PIN do ví giữ.

## 8. 07 AI: "Two models and a profile that adapts"

- **Trên slide:**
  - Một lần nhập PIN qua ba câu hỏi: Human or bot? (LightGBM, 32 đặc trưng) · Replayed? (so khoảng cách) · The owner? (LightGBM, 24 đặc trưng) → đồng hồ rủi ro → Allow / Ask again / Hold.
  - Khối "The profile learns over time": Set up → Confident Allow → Profile updates; **59% → 80%** (10 lần đăng ký + 20 lần dùng).
  - Biểu đồ cột: 3, 5, 10, 25, 50, 100 lần đăng ký → 38, 44, 59, 76, 84, 92% chủ máy được chấp nhận.
- **Khi nói:** hồ sơ chỉ cập nhật sau một lần Allow chắc chắn với PIN đúng, và có giới hạn trôi.
- **Đừng nói:**
  - "Sau 100 lần chuyển thì đạt 92%". Trục ngang là **số lần đăng ký**, và dữ liệu là **bàn phím máy tính (CMU)**, không phải màn hình cảm ứng.
  - Phải giữ đúng điều kiện đo: người lạ bị giữ ở mức 20%.

## 9. 08 Evaluation: "Tested on PIN entries from 97 people"

- **Trên slide:**
  - Ba số chính: **89/100** lần chủ máy không bị hỏi thêm · **27/100** người lạ có PIN vẫn lọt · **100%** bot đơn giản bị giữ.
  - Tấn công khó: bot có nhịp giống người bị chặn 89% · phát lại có nhiễu ±15% bị chặn 43% · bot biết nhịp của chủ bị chặn 18%.
  - Chi phí: 3.7 ms (trung vị) · khoảng 1.6 CPU-giờ cho 1 triệu giao dịch · không cần GPU.
  - Chưa đo: người lạ dùng chính máy chủ, malware thật, tải production.
- **Khi nói:** người kiểm thử không có trong dữ liệu huấn luyện, người nhận là người đã lưu, người lạ dùng **máy khác**. Nói thẳng ra các chỗ yếu.

## 10. 09 Into MoMo: "How Innate would plug into MoMo"

- **Trên slide (đề xuất, CHƯA làm):**
  - Bàn phím PIN của MoMo + SDK native (không gửi số PIN) → Innate chấm trong hạ tầng MoMo (dữ liệu ở Việt Nam) → hệ thống rủi ro của MoMo (thêm một tín hiệu).
  - Kết quả: Allow (không thêm bước) / Ask again (quét mặt hoặc một câu) / Hold (tạm dừng và báo người dùng).
  - Lộ trình: Shadow 4–8 tuần → Recalibrate → A/B 1–5% → Expand.
  - Theo dõi: số lần phải quét mặt thêm, số vụ gian lận bắt được, số cuộc gọi hỗ trợ.
  - Viên xanh: không có bước cài đặt, học từ các lần đã quét mặt, có đồng ý và có thể tắt.
  - Viên đỏ: phải huấn luyện lại trên dữ liệu MoMo, phải thử với malware thật.
- **Khi nói:** mô hình hiện tại học từ dữ liệu StrokePIN (CC BY-NC-SA, cấm thương mại) nên phải huấn luyện lại. Việc MoMo có bàn phím PIN riêng, có bước quét mặt và có hệ thống rủi ro là hiểu biết của nhóm, **chưa kiểm chứng**.

## 11. Thank you

- **Trên slide:** slide kết thúc chính thức, giữ nguyên (đội, QR, 10 ngày, 250+ commit, 114 test, 2 mô hình).

---

## Đối chiếu với góp ý của mentor

| Góp ý | Đã làm ở | Còn thiếu |
|---|---|---|
| Làm rõ Face ID và PIN | Trang 2 (3 điện thoại), trang 6 (Face ID → PIN → Innate) | Quy định hạn mức bắt buộc quét mặt chưa kiểm chứng nên không đưa lên slide. Chỉ nói "khi quét mặt không dùng được". |
| Giả định máy chính chủ | Trang 9: "impostor on a different phone"; "owner's own phone" nằm trong mục chưa đo | Slide chưa ghi thẳng "giả định: máy của chủ". **Nên nói rõ khi trình bày.** |
| Thấy full luồng xử lý | Trang 3 (lớp, trọng số, rào chắn), trang 4 (luồng 1-2-3), trang 8 | |
| Liệt kê đặc trưng hành vi | Trang 3 (3 loại dữ liệu), trang 4 (chú giải) | Không có "lực nhấn": chúng em không đo lực. |
| Học theo thời gian + biểu đồ | Trang 8 (59→80%, cột 38→92%) | Số đo trên bàn phím máy tính, chưa có trên cảm ứng. |
| Trích dẫn nghiên cứu | Dòng Sources ở mỗi trang | Lựa chọn thiết kế (trang 7) chưa gắn nghiên cứu cụ thể. |
| So sánh thị trường | Trang 6 | Chỉ dựa trên tài liệu công khai. |
| Future work / gắn với MoMo | Trang 10 | Chưa có trang riêng cho hạn chế và kế hoạch cải tiến. Hạn chế đang nằm rải ở trang 9 và 10. |
| Ít chữ, technical | Cả bộ | |
| Đo lường thiệt hại | Trang 2 (31.73 triệu, 160 tỷ) | |
| Bot bắt chước người | Trang 9 (89% và 18%) | |

## Việc còn mở (quan trọng)

1. **Thời lượng: tổng mốc trong speaker notes khoảng 12 phút 25 giây**, trong khi mentor nói 10 phút đã gồm demo. Cần cắt khoảng 2.5 phút. Gợi ý: trang 3 và trang 7 mỗi trang còn 40 giây, trang 2 còn 1 phút, trang 5 (demo) còn 1 phút 15. Hướng dẫn của ban tổ chức từng ghi 15 phút: cần hỏi lại để chốt.
2. **Bị hỏi gõ câu quá nhiều (giám khảo đã gặp khi thử):** slide chưa trả lời ý này. Số có sẵn: 89/100 lần chủ máy không bị hỏi, tức khoảng 11/100 lần bị hỏi thêm (khoảng 1/100 bị giữ luôn). Hướng trả lời: hồ sơ học thêm thì số lần bị hỏi giảm (trang 8); với MoMo, Ask again có thể là quét mặt thay vì gõ câu.
3. **Kịch bản demo khi giám khảo tự gõ:** chuẩn bị hai tình huống (chính giám khảo gõ lại bị hỏi; người bên cạnh gõ lại lọt), nói trước rằng đây là xác suất. Không hardcode kết quả.
