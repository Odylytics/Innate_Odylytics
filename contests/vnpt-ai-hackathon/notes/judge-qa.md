# Hỏi đáp với giám khảo (bản nháp cho người thuyết trình)

> Soạn 24/12/2026, sửa 26/12/2026 theo hồ sơ đã nộp. Mọi con số lấy từ `research/results/` hoặc bản đề xuất. Chưa có số liệu nào từ API VNPT.

**1. BioCatch đã làm rồi, khác gì?** BioCatch chấm điểm rủi ro rất mạnh. Innate thêm phần sau điểm số: đoán nguyên nhân để chọn đúng cách kiểm tra, hỏi đáp tiếng Việt trước khi trừ tiền, và giới hạn số khách bị làm phiền. Hai bên có thể dùng chung.

**2. Khác FIDES thế nào?** Theo tài liệu công khai, FIDES cho mọi ca nghi ngờ qua cùng một bước camera và giọng nói. Innate chọn bước theo nguyên nhân và nhận ra chủ tài khoản qua nhịp PIN.

**3. Kẻ gian cầm đúng điện thoại của nạn nhân thì sao?** Khó hơn. Chúng tôi đã thử trên dữ liệu có 14 máy dùng chung: sai số tăng từ 0,31 lên 0,34 (E37). Kích thước vùng chạm nhìn rất tốt khi khác máy (0,12) nhưng vô dụng khi cùng máy (0,39), nên mô hình học không dùng nó. Dữ liệu đó là gõ chữ, chưa phải PIN.

**4. Tín hiệu yếu vậy sao dùng được?** Vì nó không quyết định một mình. Nó chỉ chọn ai cần kiểm tra thêm, trong ngân sách ngân hàng đặt. Khi chấp nhận 15% lần nhập của chủ thật bị nghi nhầm, Innate NGHI được 73% lần nhập của người lạ biết PIN; ở mức 5% thì 48% (E36). Con số này đo khi chủ gõ trong cùng một lượt với lúc lấy mẫu; thử trên bốn chữ số, khi chủ gõ ở lượt khác, tỷ lệ giảm từ 70% xuống 46% (E40). "Bị nghi" chưa phải "bị chặn": người bị nghi còn phải trả lời câu hỏi tự chọn, và vẫn có thể qua được.

**4b. Vậy ngoài đời còn bao nhiêu phần trăm?** Chưa biết, và chúng tôi nói thẳng điều đó trong hồ sơ. Mốc hiện có là 46% (E40), chưa cập nhật mẫu, chỉ bốn chữ số. Nếu giữ nguyên ngưỡng cũ, 36% lần nhập của chủ ở lượt khác bị nghi nhầm, nên ngưỡng phải hiệu chỉnh trên dữ liệu nhiều buổi. Vòng 2 đo khác ngày, đủ sáu chữ số, và công bố cả khoảng tin cậy.

**5. Bot biết mẫu nhịp gõ thì sao?** Đây là điểm yếu: luật đang chạy chỉ nghi được 18% (E29). Trong thử nghiệm ngoại tuyến, so thêm với chính các lần đăng ký nâng tỷ lệ này từ 17% lên 72%, đổi lại chủ tài khoản bị nghi nhầm 7% thay vì 5% (E38). Bot do nhóm tự tạo, chưa phải mã độc thật, và phần này chưa đưa vào sản phẩm.

**6. Khách bị dẫn dắt nói dối thì sao?** Kẻ lừa đảo dặn trước câu "chuyển để làm gì", nên có câu hỏi ngoài dự tính như "nhận số tài khoản bằng cách nào". Bằng chứng khoa học cho kỹ thuật này còn tranh cãi, nên câu trả lời chỉ là tín hiệu và chúng tôi phải tự đo. Phần chắc hơn là đổi hành trình: chờ, cúp máy, ngân hàng gọi lại.

**7. AI tạo sinh nói sai thì sao?** SmartBot chỉ được chọn trong danh sách câu trả lời có sẵn. Ngoài danh sách thì chuyển nhân viên. Trợ lý nhân viên phải dẫn nguồn, nguồn lạ bị bỏ.

**8. Trợ lý đúng bao nhiêu?** 34/40 câu đúng nguồn, từ chối đúng 10/10 câu ngoài tài liệu, khi chạy chế độ mô phỏng. Mục tiêu 90% chưa đạt. Câu hỏi và tài liệu do nhóm tự viết.

**9. eKYC sập thì sao?** Không bao giờ coi là đã qua. Giao dịch bị nghi thì chờ nhân viên.

**10. "Ngân sách làm phiền" có bảo đảm không?** Có về mặt lý thuyết nếu khách mới giống nhóm dùng để đặt ngưỡng. Hành vi trôi thì bảo đảm yếu đi, nên phải tính lại định kỳ và theo dõi tỷ lệ thật.

**11. Dữ liệu StrokePIN cấm thương mại?** Đúng (CC BY-NC-SA 4.0). Đã thử thay bằng dữ liệu được phép thương mại nhưng kết quả chưa hơn cách tính khoảng cách đơn giản (0,162 so với 0,159; mô hình StrokePIN 0,135). Vì vậy trước khi thí điểm phải xin phép hoặc tự thu dữ liệu.

**12. Đã có khách hàng chưa?** Chưa. Cập nhật câu này theo số phỏng vấn THẬT trước khi thuyết trình.

**13. Quyền riêng tư?** Không lưu PIN hay tọa độ chạm thô trong MVP, chỉ lưu đặc trưng. SmartBot không nhận tên hay số tài khoản. Ảnh khuôn mặt có tới VNPT eKYC, phiếu đồng ý nói rõ. Thời hạn lưu phía VNPT đang phải hỏi.

**14. Gắn vào VNPT Money bằng cách nào?** VNPT-Media nhúng SDK vào bàn phím số của ứng dụng, gọi API lúc đăng nhập, rồi trước bước trừ tiền chỉ gửi thêm bối cảnh giao dịch. Ví VNPT Pay và Mobile Money nằm chung một ứng dụng, chung một mật khẩu, nên một lần tích hợp dùng cho cả hai. Hôm nay phần thu dữ liệu chạm mới chạy trên web; SDK Android và iOS chưa làm. Chưa có thỏa thuận nào với VNPT.

**15. Gửi vị trí chạm thì có lộ mật khẩu không?** Mô hình chỉ dùng khoảng thời gian và độ lệch so với tâm phím, không cần biết phím nào được nhấn (`backend/app/scoring/features.py`). SDK thí điểm sẽ tính độ lệch ngay trên máy và không gửi mật khẩu. Bản web hiện tại vẫn gửi nhãn phím và tọa độ, chỉ dùng với PIN thử; nói rõ điều này nếu được hỏi.

**16. Khách vào bằng khuôn mặt hay vân tay thì lấy đâu ra nhịp PIN?** Không có. Khi đó ở két Innate chỉ dùng bối cảnh giao dịch (người nhận, số tiền, cuộc gọi, điều khiển từ xa), và các bước quét mặt theo hạn mức của ví vẫn giữ nguyên. Chưa biết tỷ lệ khách VNPT Money vào bằng cách nào; đây là câu nên hỏi VNPT-Media.

**17. Nếu VNPT Money dùng bàn phím của hệ điều hành?** Khi đó chỉ còn nhịp thời gian, mất vị trí chạm. Cần bàn phím số riêng trong ứng dụng. Nhóm chưa kiểm tra ứng dụng thật.

**18. Innate giúp gì khi đăng nhập?** Quét mặt khớp thì vào. Trượt ba lần thì ứng dụng hỏi mã PIN, nên ai cầm máy và biết PIN cũng vào được. Innate chấm đúng lần nhập đó. Đúng nhịp của chủ: vào ví, điểm đi theo phiên. Nghi người khác: SmartBot hỏi một câu khách đã tự chọn lúc thiết lập. Đúng đáp án và giống nhịp thì vào nhưng mang dấu "từng bị nghi"; chỉ đúng một trong hai thì chép thêm một câu cho sẵn; sai cả hai thì gặp nhân viên. Nghi là máy: dừng, xác minh kênh khác. Bản mẫu đã chạy luồng này, phần quét mặt là mô phỏng. Chưa đo trên người vừa trượt khuôn mặt.

**19. Chủ thật bị nghi nhầm thì sao?** Trả lời câu hỏi mình đã chọn là vào ví; lỡ quên đáp án thì chép một câu. Dấu "từng bị nghi" còn đó, nên khi gửi cho người nhận mới hoặc khoản lớn khách quét mặt thêm một lần; khớp thì dấu được gỡ. Không qua thì gặp nhân viên, và khách cũng có thể tự bấm "Gặp nhân viên" ngay ở câu hỏi. Ba lần trượt mặt không bị tính là dấu hiệu xấu, vì chủ thật cũng trượt khi thiếu sáng hay đeo khẩu trang.

**20. Người hay dùng khuôn mặt ít nhập mật khẩu thì lấy đâu ra mẫu?** Lấy ngay lúc tạo mật khẩu, khi khách đồng ý (3–5 lần nhập và ba câu hỏi tự chọn). Khách đã có mật khẩu từ trước thì cần xin nhập lại vài lần. Mẫu cũng cũ dần nếu lâu không nhập, và nhóm chưa đo ảnh hưởng này.

**21. Vụ ở đầu bài, Innate có chặn được không?** Không ai khẳng định được, vì không có dữ liệu chạm của vụ đó. Đây là loại tình huống Innate được thiết kế để bắt: đúng mật khẩu, khác người nhập. Ở mức 15%, khoảng một phần tư lần nhập của người lạ không bị nghi, và một phần những người bị nghi có thể qua bước hỏi thêm.

**22. Chủ đang ngủ thì kẻ gian đưa máy vào mặt chủ được không?** Đó là rủi ro thật của mọi bước kiểm tra khuôn mặt, và vào bằng mặt thì không có điểm nhịp. Cần bước kiểm tra sống bắt khách mở mắt hoặc làm theo yêu cầu. Nhóm chưa thử điều này với VNPT eKYC vì chưa có khóa; sẽ thử ở Vòng 2.

**23. Bước PIN và bước hỏi thêm cộng lại chặn được bao nhiêu?** Chưa đo. Câu hỏi tự chọn là thiết kế mới, chưa có số nào. Bước chép câu có số riêng: trên 1.000 người gõ tiếng Anh, thử một lần, khoảng 34% người lạ lọt và 10% chủ thật bị trượt (E34). Không nhân hai con số với nhau, vì cùng một người làm cả hai bước. Vòng 2 đo tất cả trên cùng một nhóm người, kể cả khi người lạ đã biết đáp án.

**24. Sao lúc chuyển tiền không hỏi lại PIN?** Để khách không thêm bước. Đổi lại, Innate không thấy được người cầm máy SAU khi chủ đã mở ví; khi đó chỉ còn bối cảnh giao dịch và các bước của ví.

**25. Mã độc chuyển tiền sau khi chủ đã vào ví thì sao?** Nhịp PIN không thấy được. Innate dựa vào tín hiệu điều khiển từ xa do ứng dụng báo để khuyến nghị tạm giữ. Nếu ứng dụng không phát hiện thì Innate cũng không.

**26. SmartBot có chấm nhịp gõ không?** Không. API không trả về thời gian gõ phím, nên SmartBot chỉ đưa câu hỏi, còn ô trả lời là của Innate. Đáp án không gửi sang SmartBot, và chỉ lưu dạng băm.

**27. TPBank đã có AI chặn giao dịch lạ, khác gì?** TPBank (công bố 8/2026) chấm thiết bị đăng nhập, tài khoản nhận và thời điểm chuyển, rồi đòi căn cước và khuôn mặt khi nghi. Đó là dấu hiệu của GIAO DỊCH. Innate thêm dấu hiệu của NGƯỜI đang chạm, và chọn bước kiểm tra theo nguyên nhân. Nhóm mới đọc tin báo chí, chưa thấy tài liệu kỹ thuật của TPBank, nên chỉ nói "chưa thấy công bố", không nói "không có".

**28. Con số 64 vụ ở đâu ra?** Phí giả định 2.000 đồng × 1 triệu tài khoản = 2 tỷ đồng mỗi năm. Mỗi vụ như vụ mở đầu mất 31,73 triệu đồng, vậy 64 vụ thì số tiền giữ lại cho KHÁCH bằng phí. So sánh: khảo sát cuối 2025 cho 1 nạn nhân trên 555 người, khoảng 1.800 trên một triệu. Chưa gồm phí tích hợp và phí gọi dịch vụ VNPT. Đây là phép tính, chưa phải kết quả đo.

**29. "Chưa tới một câu mỗi năm" tính sao?** 10 lần đăng nhập mỗi tháng × 12 × 5% rơi về PIN × 15% nghi nhầm = 0,9. Hai con số đầu là giả định; VNPT có số thật thì thay vào.

**30. Khuôn mặt đã bắt buộc rồi, cần gì Innate?** Khuôn mặt vô hiệu khi chính chủ bị lừa, và 10/2026 lãnh đạo Cục A05 nói nhiều ngân hàng vẫn bị vượt qua bằng ảnh tĩnh hay video ngắn. Đừng dùng ý này để chê VNPT eKYC: eKYC đã đạt kiểm thử cấp độ 2.

**31. Giám khảo thử trang web mà người lạ vẫn qua thì sao?** Nói trước khi họ thử: khoảng một phần tư lần nhập của người lạ không bị nghi, và trang này còn dùng luồng cũ (hỏi PIN lúc chuyển tiền).
