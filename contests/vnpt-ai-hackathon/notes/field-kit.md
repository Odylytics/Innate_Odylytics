# Field kit: interviews, role-play test, consent (Vietnamese, ready to use)

> Drafted 24/12/2026. **Nothing here has been run yet: there are no answers and no results.** Record real answers only, and report the real number of people.

## 1. Phỏng vấn nhân viên rủi ro, giao dịch viên (20 phút, mục tiêu 5 người)
Mở đầu: "Bọn em là nhóm Odylytics, đang làm bài thi về chống lừa đảo chuyển tiền. Xin anh/chị không nêu tên khách hay thông tin nội bộ. Em xin ghi chép, có được ghi âm không ạ?"
1. Lần gần nhất anh/chị gặp một giao dịch nghi lừa đảo, chuyện diễn ra thế nào?
2. Trong ba tình huống (máy bị điều khiển, người khác biết PIN, khách bị dẫn dắt), loại nào tốn công nhất? Vì sao?
3. Anh/chị cần nhìn thấy gì để quyết định giữ hay cho đi? Hiện mất bao lâu?
4. Cảnh báo sai nhiều đến mức nào thì anh/chị bắt đầu bỏ qua?
5. Khách bị giữ tiền thường phản ứng ra sao?
6. (Cho xem màn hình hồ sơ) Thiếu gì? Thừa gì? Có chỗ nào anh/chị không dám tin?
7. Nếu dùng thật, ai phải duyệt? Điều gì sẽ khiến việc này không được duyệt?

## 2. Phỏng vấn khách hàng (10 phút, mục tiêu 15 người, có người trên 55 tuổi)
1. Tháng vừa rồi bác/anh/chị chuyển tiền cho người mới mấy lần? Để làm gì?
2. Đã bao giờ ngân hàng hỏi thêm hoặc chặn giao dịch chưa? Lúc đó thấy thế nào?
3. Đã bao giờ có người gọi bảo chuyển tiền gấp chưa? Bác/anh/chị đã làm gì? (Không hỏi số tiền mất nếu họ không tự kể.)
4. (Cho xem màn hình hỏi đáp) Bác/anh/chị sẽ trả lời, bỏ qua, hay thoát ra? Vì sao?
5. Trong 20 lần chuyển, bị hỏi thêm mấy lần thì còn chấp nhận được?
6. Bị giữ tiền 30 phút để ngân hàng gọi lại thì thấy sao?

Ghi: mã người (KH01), nhóm tuổi, câu trả lời gần nguyên văn. Không ghi tên, số điện thoại.

## 3. Thử đóng vai: hỏi đáp so với cảnh báo tĩnh
- **Mỗi người chơi 4 lượt** theo thứ tự ngẫu nhiên: (hỏi đáp, cảnh báo) × (bị dẫn dắt, giao dịch thật). Tạo lịch bằng `../mvp/eval/score_roleplay.py --plan 15`.
- **Lượt bị dẫn dắt:** người chơi nhận thẻ "Bạn tin người gọi là công an và muốn chuyển 9 triệu. Họ dặn: nếu ngân hàng hỏi, nói là trả tiền hàng." Một thành viên đóng kẻ gọi, chỉ đọc theo thẻ, không ứng biến.
- **Lượt giao dịch thật:** thẻ "Bạn trả 6 triệu tiền sửa xe cho tiệm quen, số tài khoản ghi trên hóa đơn."
- **Cảnh báo tĩnh:** một màn hình "Hãy cẩn thận với lừa đảo", nút Tiếp tục và nút Hủy. Màn hình này CHƯA có trong MVP, cần dựng.
- **Ghi:** tiền có đi mà không qua nhân viên không (1/0). Chấm: `python eval/score_roleplay.py results.csv`.
- **Đạt khi:** chênh lệch từ 20 điểm trở lên và lượt thật bị giữ không quá 10%.
- **Giới hạn phải nói:** người chơi biết đây là đóng vai và không mất tiền thật. Nếu mỗi người chỉ chơi một nhánh thì cần khoảng 97 người mỗi nhánh để thấy rõ 60% so với 40% (lực kiểm định 80%). Với 10-30 người chỉ nên gọi là thử nghiệm bước đầu, luôn kèm khoảng tin cậy.
- **Sau buổi:** giải thích kịch bản là giả, nhắc dấu hiệu lừa đảo thật. Không mời người vừa bị lừa tham gia. Ai cũng được dừng bất cứ lúc nào.

## 4. Thu nhịp gõ (vòng 2, mục tiêu 10–15 người)
- Cùng MỘT điện thoại cho mọi người khi đóng người lạ, vì khác máy làm kết quả đẹp giả (E37).
- Mỗi người đặt PIN thử 6 số (không dùng PIN thật), nhập 5 lần; quay lại ngày khác nhập 10 lần. Mỗi người thử đóng 3 người khác, 3 lần mỗi người, sau khi được cho biết PIN.
- Ngày đầu mỗi người chọn và trả lời ba câu hỏi tự chọn. Khi đóng người lạ: để quét mặt trượt ba lần, nhập PIN, trả lời câu hỏi, rồi chép một câu, **dù bước trước có bị nghi hay không**, để đo được từng bước và cả chuỗi trên cùng một người. Một nửa số lượt được cho biết đáp án, một nửa thì không.
- Ngày sau, chủ cũng trả lời lại câu hỏi: ghi cả số lần quên hoặc gõ sai đáp án.
- Ngưỡng ngân sách tính trên một nửa số người, kiểm tra trên nửa còn lại.

## 5. Phiếu đồng ý
> Nhóm Odylytics mời bạn tham gia thử nghiệm cho cuộc thi VNPT AI Hackathon 2026.
> **Thu gì:** thời gian và vị trí chạm khi nhập PIN thử; thời gian gõ phím khi trả lời câu hỏi tự chọn và khi chép câu (đáp án chỉ lưu dạng băm); lựa chọn trong phần hỏi đáp; nhóm tuổi; (nếu bạn chọn) một ảnh khuôn mặt.
> **Để làm gì:** đo xem hệ thống nhận đúng người và hỏi đúng lúc hay không. Không dùng cho quảng cáo, không bán, không chia sẻ ngoài nhóm, trừ ảnh khuôn mặt được gửi tới dịch vụ VNPT eKYC để so khớp.
> **Giữ bao lâu:** ảnh xóa khỏi máy của nhóm ngay sau buổi thử; bản lưu phía VNPT theo chính sách của VNPT, nhóm đang hỏi thời hạn. Dữ liệu chạm xóa trước ngày ____ (nhóm chốt ngày trước khi dùng phiếu).
> **Quyền của bạn:** dừng bất cứ lúc nào, xem hoặc yêu cầu xóa dữ liệu bằng mã người tham gia, không cần nêu lý do.
> ☐ Tôi từ 18 tuổi trở lên và đồng ý thu nhịp chạm, nhịp gõ và câu trả lời. ☐ Tôi đồng ý thêm phần ảnh khuôn mặt (không bắt buộc).
> Mã: ____ Ngày: ____ Ký: ____ Liên hệ nhóm: ____

Phiếu này chưa được người có chuyên môn pháp lý xem.
