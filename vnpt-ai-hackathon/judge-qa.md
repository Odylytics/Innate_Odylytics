# Hỏi đáp với giám khảo (bản nháp cho người thuyết trình)

> Soạn 24/12/2026. Mọi con số lấy từ `research/results/` hoặc bản đề xuất. Chưa có số liệu nào từ API VNPT.

**1. BioCatch đã làm rồi, khác gì?** BioCatch chấm điểm rủi ro rất mạnh. Innate thêm phần sau điểm số: đoán nguyên nhân để chọn đúng cách kiểm tra, hỏi đáp tiếng Việt trước khi trừ tiền, và giới hạn số khách bị làm phiền. Hai bên có thể dùng chung.

**2. Khác FIDES thế nào?** Theo tài liệu công khai, FIDES cho mọi ca nghi ngờ qua cùng một bước camera và giọng nói. Innate chọn bước theo nguyên nhân và nhận ra chủ tài khoản qua nhịp PIN.

**3. Kẻ gian cầm đúng điện thoại của nạn nhân thì sao?** Khó hơn. Chúng tôi đã thử trên dữ liệu có 14 máy dùng chung: sai số tăng từ 0,31 lên 0,34 (E37). Kích thước vùng chạm nhìn rất tốt khi khác máy (0,12) nhưng vô dụng khi cùng máy (0,39), nên mô hình học không dùng nó. Dữ liệu đó là gõ chữ, chưa phải PIN.

**4. Tín hiệu yếu vậy sao dùng được?** Vì nó không quyết định một mình. Nó chỉ chọn ai cần kiểm tra thêm, trong ngân sách ngân hàng đặt. Với ngân sách 15% ở nhóm người nhận mới, chặn được 73% người lạ biết PIN; với 5% thì 48% (E36).

**5. Bot biết mẫu nhịp gõ thì sao?** Đây là điểm yếu: mô hình hiện tại bắt khoảng 17%. Thử nghiệm so với chính các lần đăng ký nâng lên 72%, đổi lại chủ tài khoản bị nghi nhầm 7% thay vì 5% (E38). Bot do nhóm tự tạo, chưa phải mã độc thật, và phần này chưa đưa vào sản phẩm.

**6. Khách bị dẫn dắt nói dối thì sao?** Kẻ lừa đảo dặn trước câu "chuyển để làm gì", nên có câu hỏi ngoài dự tính như "nhận số tài khoản bằng cách nào". Bằng chứng khoa học cho kỹ thuật này còn tranh cãi, nên câu trả lời chỉ là tín hiệu và chúng tôi phải tự đo. Phần chắc hơn là đổi hành trình: chờ, cúp máy, ngân hàng gọi lại.

**7. AI tạo sinh nói sai thì sao?** SmartBot chỉ được chọn trong danh sách câu trả lời có sẵn. Ngoài danh sách thì chuyển nhân viên. Trợ lý nhân viên phải dẫn nguồn, nguồn lạ bị bỏ.

**8. Trợ lý đúng bao nhiêu?** 34/40 câu đúng nguồn, từ chối đúng 10/10 câu ngoài tài liệu, khi chạy chế độ mô phỏng. Mục tiêu 90% chưa đạt. Câu hỏi và tài liệu do nhóm tự viết.

**9. eKYC sập thì sao?** Không bao giờ coi là đã qua. Giao dịch giá trị cao chờ nhân viên, giao dịch thường quay về cách xác thực sẵn có.

**10. "Ngân sách làm phiền" có bảo đảm không?** Có về mặt lý thuyết nếu khách mới giống nhóm dùng để đặt ngưỡng. Hành vi trôi thì bảo đảm yếu đi, nên phải tính lại định kỳ và theo dõi tỷ lệ thật.

**11. Dữ liệu StrokePIN cấm thương mại?** Đúng (CC BY-NC-SA 4.0). Đã thử thay bằng dữ liệu được phép thương mại nhưng kết quả chưa hơn cách tính khoảng cách đơn giản (0,162 so với 0,159; mô hình StrokePIN 0,135). Vì vậy trước khi thí điểm phải xin phép hoặc tự thu dữ liệu.

**12. Đã có khách hàng chưa?** Chưa. Cập nhật câu này theo số phỏng vấn THẬT trước khi thuyết trình.

**13. Quyền riêng tư?** Không lưu PIN hay tọa độ chạm thô trong MVP, chỉ lưu đặc trưng. SmartBot không nhận tên hay số tài khoản. Ảnh khuôn mặt có tới VNPT eKYC, phiếu đồng ý nói rõ. Thời hạn lưu phía VNPT đang phải hỏi.
