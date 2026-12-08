# Innate slides: những gì đã sửa (bản v2)

File: `Innate-slides-final-v2.pptx` (cùng thư mục này). Bản gốc `Innate-slides-final.pptx` trong Downloads vẫn còn nguyên.

Ghi chú này dành cho **Tí và Tom** để viết script thuyết trình. Mỗi slide gồm 2 phần: **Đã sửa** (thay đổi so với bản cũ) và **Lưu ý khi nói** (chỗ nào nên nhấn, chỗ nào nên nói khớp chữ trên slide).

---

## Quy ước chung cả bộ slide (quan trọng khi viết script)

- **Tên 3 kết quả đã thống nhất:** **Allow / Ask again / Hold**.
  - Không nói "step up" nữa. Trên slide 7 vẫn có `allow` / `step_up` / `hold`, nhưng chỉ là chữ nhỏ font code, ghi tên kết quả mà API trả về cho ví.
  - Khi nói: "Innate trả về một trong ba kết quả: cho qua (Allow), hỏi lại (Ask again), hoặc tạm giữ (Hold)."
- **Màu sắc mang nghĩa:** xanh = Allow, vàng = Ask again, đỏ = Hold. Những chỗ trước đây dùng đỏ hay vàng chỉ để trang trí đều đã đổi sang tông xanh, tránh người xem hiểu lầm.
- **"Ask again" nghĩa là gì:** quét khuôn mặt, hoặc gõ lại một câu ngắn ("Face or a sentence"). Slide 4, 5 và 7 đều dùng đúng cách nói này.

---

## Slide 1: Mở đầu

**Đã sửa**
- Logo **innate** to ở giữa slide để nhìn vào là biết tên dự án. Phía trên là dòng "MOMO TECH CONTEST 2026".
- Odylytics, HCMUT, UTS gom thành một hàng logo nhỏ trên cùng.
- Đã xoá: "Powered by", "CYBERSECURITY + ANTI-FRAUD", đoạn "Innate learns how you tap your PIN…", chữ "Members:".
- Nội dung còn lại:
  - Tiêu đề: "Silent human verification for every transfer"
  - Câu nhấn: "Your behavior is your signature"
  - Tên 3 thành viên
- Nền: bỏ hình vòng cung xanh, thay bằng line sóng mảnh ở góc trên trái và dưới phải (giống brochure).

**Lưu ý khi nói**
- Đoạn "Innate learns how you tap your PIN, and spots bots and impostors before the money moves" đã bỏ khỏi slide. Nhưng đây là câu giới thiệu rất hay, **nên đưa vào lời nói** ở slide này.

---

## Slide 2: 01 Problem ("A PIN can be stolen. Then the money leaves")

**Đã sửa**
- Vẽ lại 2 điện thoại theo kiểu iPhone mới: có Dynamic Island, đúng tỉ lệ. Máy to hơn và dời sang trái cho thẳng hàng với "8 trillion+".
- Nội dung trên 2 máy vẫn giữ: popup "Security Update", nút ALLOW; màn chuyển tiền 50,000,000 VND tự bấm phím.
- 6 ô luồng tấn công A/B: chữ in đậm, căn giữa.
- Khung "TODAY'S CHECKS" rộng ra cho dễ đọc.

**Lưu ý khi nói**
- Nội dung chữ không đổi. Có 2 kịch bản tấn công:
  - **A:** malware điều khiển từ xa.
  - **B:** người biết PIN.
- Cả hai đều vượt qua được mọi bước kiểm tra hiện nay → "Who is touching the screen?"

---

## Slide 3: 02 The insight ("The PIN is the same. The hands are not")

**Đã sửa**
- Khung "DIFFERENT: HOW YOU TAP IT" chia thành 2 cột **Person A** và **Person B**, có chấm màu giống biểu đồ.
  - Person A: số màu trắng.
  - Person B: số màu xanh mint.
- Bỏ dấu `|` và dòng "Person A | Person B" ở cuối khung.

**Lưu ý khi nói**
- 4 con số này **không phải đúng với sai**, chỉ là **hai người khác nhau**:
  - Giữ phím 4: Person A **57 ms**, Person B **88 ms**.
  - Từ phím 2 sang phím 5: Person A **166 ms**, Person B **253 ms**.
- Cùng một mã PIN 147258, nhưng hai người gõ theo nhịp khác nhau.

---

## Slide 4: 03 The product ("Innate checks how a PIN is typed, not just which PIN")

**Đã sửa**
- 3 ô quyết định đổi thành **Allow / Ask again / Hold** (trước là allow / step_up / hold), khớp câu phụ đề "allow, ask again, or hold".
- Số 1, 2, 3 trên sơ đồ lớp xanh giờ là số trắng trên chấm tròn xanh đậm, cùng kiểu với các icon 1, 2, 3 bên phải.
- Rút gọn: "Rules + LightGBM", "Your rhythm + LightGBM" (bỏ chữ "our … model").

**Lưu ý khi nói**
- Innate trả lời 3 câu hỏi:
  1. **Human or machine?** (chặn script/malware)
  2. **Owner or impostor?** (chặn người chỉ biết PIN)
  3. **Live or replayed?** (chặn ghi lại rồi phát lại)

---

## Slide 5: 04 Live demo ("One PIN, three attempts, three answers")

**Đã sửa**
- 3 điện thoại chỉnh lại theo đúng tỉ lệ iPhone.
- Bỏ 3 vòng tròn nền, thay bằng 3 thẻ màu nhạt ôm trọn từng cột.
- Nút trên điện thoại đổi thành **Allow / Hold / Ask again**.

**Lưu ý khi nói**
- 3 tình huống, cùng một mã PIN:
  1. **The owner** (chủ máy) → Allow. Không hiện gì, tiền đi luôn.
  2. **A bot** → Hold. Nhịp gõ đều quá, bấm trúng ngay tâm phím.
  3. **A teammate** (biết PIN, tự tay gõ) → Ask again. Nhịp gõ khác chủ máy, phải gõ lại một câu.
- Trên sân khấu điểm số chạy thật (live).

---

## Slide 6: 05 Evidence ("Measured on 97 real people")

**Đã sửa**
- Câu "Every even-rhythm script and near copy of a session was held." đổi từ đỏ sang xanh mint, vì đây là tin tốt.
- Tiêu đề "SOMEONE WHO KNOWS YOUR PIN" nằm gọn trên một dòng.

**Lưu ý khi nói**
- **27 of 100** người biết PIN lọt qua mà không bị kiểm tra. Nếu chỉ có PIN thì cả 100 người đều lọt.
- Chủ máy thật: **89/100** không thấy gì, 10 bị hỏi lại một lần, 1 bị giữ.

**⚠️ CHƯA CHỐT, team cần quyết trước khi viết script slide này**
1. **Cột phải có số liệu nhìn như mâu thuẫn:**
   - Biểu đồ (dữ liệu bàn phím): học 3 lần nhập → 38%, 10 lần → 59%, 100 lần → 92%.
   - Dòng cuối lại ghi "2 to 4 entries: 87 to 90% of owners pass".
   - Giám khảo có thể hỏi: "Học ít hơn mà kết quả cao hơn?" Cần nói rõ đây là **hai bộ dữ liệu khác nhau** (bàn phím và điện thoại), và "pass" tính những gì (có gồm người được hỏi lại không). Nên chuẩn bị sẵn câu trả lời.
2. **Có đảo số 27 thành "73 of 100 get caught" không?** Cùng một số liệu, chỉ là nói theo hướng tích cực. Slide chưa đổi.

---

## Slide 7: 06 For the wallet ("Plug in behind the PIN pad. Switch on in three steps")

**Đã sửa**
- 3 ô kết quả ghi **Allow** `allow`, **Ask again** `step_up`, **Hold** `hold`: tên dễ đọc kèm tên API ở bên cạnh.
- Mô tả Ask again đổi thành "Face or a sentence".
- Lộ trình 3 bước: "1 Shadow → 2 **Ask again** → 3 Hold". Hai câu "Turn on `step_up`." và "Turn on `hold`." để tên API bằng font code.

**Lưu ý khi nói**
- Ví điện tử gọi 2 API:
  1. Gửi nhịp gõ.
  2. Hỏi điểm số.
- Innate trả về 1 trong 3 kết quả; ví tự quyết làm gì với kết quả đó ("Your rules act").
- Lộ trình triển khai:
  1. **Shadow:** chỉ chấm điểm, người dùng không thấy gì.
  2. **Ask again:** bật bước hỏi lại.
  3. **Hold:** bật tạm giữ.
- Chi phí: khoảng **1.6 giờ CPU cho 1 triệu giao dịch**, không cần GPU, model dưới 0.4 MB.

---

## Slide 8: 07 Why Innate ("Not a replacement. It makes the PIN you have stronger")

**Đã sửa**
- Câu tóm tắt dưới bảng so sánh đổi thành:
  > **Face catches the same attacks, but only when it asks.**
  > **Innate checks every transfer, silently.**

**Lưu ý khi nói**
- Đây là câu trả lời cho câu hỏi "Innate hơn Face ở đâu?":
  - Ở 2 hàng tấn công (script, người biết PIN), Face và Innate chặn được tương đương.
  - Nhưng Face phải bắt người dùng làm thêm một bước. Innate kiểm tra **mọi giao dịch** mà không làm phiền ai.
- Cột phải gồm 4 ý:
  1. Đọc bước nhập PIN mà người dùng vốn đã làm.
  2. Chỉ cần vài lần nhập là bắt đầu chạy được.
  3. Mỗi quyết định đều có lý do, không để LLM quyết định.
  4. Ví điện tử sở hữu: mã nguồn mở, chạy trên server của ví.

---

## Slide 9: 08 Impact and next ("Stop the transfer before the money leaves")

**Đã sửa**
- Thêm số lên 2 thanh so sánh: **100** (PIN check alone) và **27** (With Innate).
- Ô Model: "Next: deeper model, error 29% → 20% (offline test)".

**Lưu ý khi nói**
- **Giảm tới 73%** thiệt hại do người biết PIN gây ra: 100 xuống còn 27, khớp với slide 6.
- Nhớ nói phần chú thích: đây là trường hợp tốt nhất (kẻ gian không vượt được bước kiểm tra thêm). Con số **không áp dụng** khi chính nạn nhân bị lừa và tự chuyển tiền.
- Hàng "What we build next" gồm 4 hướng, mỗi hướng có Today và Next:
  - Data
  - Capture
  - Attacks
  - Model

---

## Slide 10: Thank you

**Đã sửa**
- Timeline 10 ngày đổi sang một tông xanh (đậm dần sang mint), không còn đỏ hay vàng. Chữ "10 DAYS" chuyển sang trắng.
- Nền dùng chung line sóng với slide 1, cho slide mở đầu và kết thúc đồng bộ.
- Mốc cuối đổi thành "Ask-again check, audit, hand-in".
- QR to hơn. Thanh số liệu (250+ commits, 30+ experiments, 114 automated tests, 2 models trained by us): chữ nhỏ giờ thẳng hàng giữa với số to.

**Lưu ý khi nói**
- Kết bằng câu: **"PIN is what you know. Innate is how you are."**
- Mời giám khảo quét QR: "Scan. Try it. Break it."

---

## Cần kiểm tra khi mở bằng PowerPoint

Máy sửa slide không có font Sora/Manrope nên hình xem trước dùng font thay thế. Mở bằng PowerPoint hoặc Keynote, xem nhanh mấy chỗ này:
- **Slide 7:** dòng "Ask again `step_up`" có bị rớt xuống 2 dòng không.
- **Slide 10:** line sóng góc dưới phải có làm khó đọc dòng "Ask-again check, audit, hand-in" không.
