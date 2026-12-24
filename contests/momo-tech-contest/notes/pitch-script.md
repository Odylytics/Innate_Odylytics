# Final pitch script (pitch 11/12/2026)

> For `contests/momo-tech-contest/submission/final/Innate-slides-final.pptx` (10 pages). 10 minutes pitch (this script: 9:30) + 10 minutes Q&A. Slides are in English, spoken in Vietnamese. The lines below are the deck's speaker notes (copied 08/12): if you change one, change both. "→" is the hand-over sentence to the next page. Figures are the live rule (A 0.35 + two gates), known recipient.
>
> The judge Q&A is a private team file and is deliberately not in this public repository.

## 1. Cover (0:15)

Chúng em là Odylytics. Innate trả lời một câu hỏi lúc chuyển tiền: ai đang chạm vào màn hình. → Trước hết, vì sao câu hỏi này đáng tiền.

## 2. Problem (1:10)

Ba con số: hơn 8 nghìn tỷ mất vì lừa đảo trực tuyến (mọi loại, kể cả nạn nhân tự chuyển, loại đó Innate không chặn được); 34% người dùng smartphone dính mã độc; một đường dây VNeID giả lấy hơn 160 tỷ. Hai lối vào: mã độc tự bấm, hoặc người biết PIN. Cả hai đều qua được mọi kiểm tra hiện nay. → Vậy còn gì phân biệt được họ với chủ máy?

## 3. The insight (0:50)

Hai người thật cùng gõ 147258: giữ phím 4 là 57 so với 88 mili giây, từ phím 2 sang 5 là 166 so với 253. Mã thì sao chép được, cách gõ khó hơn nhiều. Chúng em giữ nguyên bước PIN, chỉ đọc thêm cách gõ. Nếu hỏi vì sao gộp một điểm số: bốn cổng chặn, mỗi cổng đúng 95%, sẽ chặn oan gần 1 trên 5 chủ máy. → Đó là Innate.

## 4. The product (0:50)

Innate là dịch vụ chấm điểm rủi ro đứng sau bàn phím PIN. Ba câu hỏi: người hay máy (luật + LightGBM), chủ hay người lạ (nhịp của bạn + LightGBM), thật hay phát lại. Hai model do nhóm tự huấn luyện trên dữ liệu PIN công khai và bot tự viết. → Xem nó chạy.

## 5. Live demo (1:30)

DEMO trên điện thoại thật, trang Try it. Thứ tự: (1) chủ chuyển cho người quen, thường Allow; (2) bấm giả lập bot, mong đợi Hold, không khoá gì; (3) đồng đội biết PIN gõ tay, thường Ask again, để cuối vì nếu ra hold sẽ khoá tài khoản. Nói rõ: bot demo là loại dễ (gõ đều, bấm đúng tâm phím). Nếu mạng lỗi, giải thích bằng ba màn hình trên slide (đây là mockup, không phải kết quả đo). → Demo là một lần; đây là đo trên 97 người.

## 6. Evidence (1:20)

Người biết PIN: 27 trên 100 vẫn lọt, so với 100 khi chỉ có PIN. Chủ máy: 89 trên 100 không thấy gì, 10 bị hỏi thêm, 1 bị giữ. Đường tăng theo số lần nhập là dữ liệu bàn phím máy tính; trên điện thoại mới đo được 2 đến 4 lần. Con số có thể đẹp hơn thực tế vì người giả dùng máy khác. → Đưa vào ví thì làm thế nào?

## 7. For the wallet (1:10)

Đi theo hình từ trái sang: màn hình PIN của ví ghi thời gian và vị trí chạm (hôm nay là bản web, native SDK là bước tiếp), máy chủ ví gọi hai API, Innate trả Allow / Ask again / Hold (trên API là allow, step_up, hold) kèm lý do, ví tự quyết theo luật của mình. Ba bước: chạy ngầm, hỏi thêm khi nghi ngờ, rồi mới giữ giao dịch. Tính toán khoảng 1,6 giờ CPU cho 1 triệu giao dịch (đo trên máy phát triển, chưa tính mạng và database thật). Trước khi chạy thật: xin đồng ý, huấn luyện lại trên dữ liệu của ví, đo tải. Chúng em không báo giá vì không biết lượng giao dịch của ví. → Ví đã có nhiều lớp, sao cần thêm?

## 8. Why Innate (0:55)

Không thay lớp nào. PIN và kiểm tra thiết bị chạy mọi lần nhưng không nhìn con người; khuôn mặt nhìn con người nhưng chỉ khi được yêu cầu. Innate nhìn con người ở mọi giao dịch, im lặng. Khi không có bước quét mặt, người biết PIN bị để ý khoảng 73 trên 100 lần, không phải tất cả, nên nó là lớp bổ sung. Cái Innate thêm vào: đọc đúng bước PIN, cần ít mẫu, có lý do, ví sở hữu. (Chỉ khi bị hỏi: 73% đo khi người lạ dùng máy khác, cùng máy chưa đo; app bị can thiệp là việc của kiểm tra thiết bị; phân tích hành vi đã có sản phẩm thương mại như BioCatch.) → Giá trị cuối cùng là gì?

## 9. Impact and next (1:00)

Với gian lận do người biết PIN, tối đa giảm 73% thiệt hại kỳ vọng: trường hợp tốt nhất, khi họ không qua được bước kiểm tra thêm. Không cứu được người tự chuyển tiền cho kẻ lừa. Tiếp theo: dữ liệu thật có đồng ý, SDK native, mã độc thật, model sâu hơn (một lần chạy thử, chưa đưa vào sản phẩm). → Và chúng em là ai. (Chỉ khi bị hỏi: bot đã biết nhịp của nạn nhân hiện vẫn qua 82%.)

## 10. Thank you (0:30)

Quân (1) kỹ sư AI, Quân (2) digital marketing, Nghĩa kỹ sư fullstack. 10 ngày, hơn 250 commit, 114 bài test, mã mở. Mời ban giám khảo quét mã, thử phá. Cảm ơn.
