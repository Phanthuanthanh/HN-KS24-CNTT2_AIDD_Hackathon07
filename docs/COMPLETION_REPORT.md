# Báo cáo triển khai và đối chiếu yêu cầu

## Kết quả sản phẩm

| Yêu cầu đề | Kết quả triển khai | Kiểm chứng |
|---|---|---|
| 4.1 Tìm tên không phân biệt hoa thường, trim hai đầu, từ rỗng không lọc | Hoàn thành; kết hợp AND với status/specialty | nguyen / NGUYEN / dấu cách đều ra #1,#8,#19; bộ lọc GENERAL+BOOKED còn #1 |
| 4.1 Chuyên khoa và lỗi 400 | Hoàn thành backend và select trên React | GENERAL/PEDIATRICS/DERMATOLOGY; INVALID ->400 |
| 4.1 Check-in | Hoàn thành biểu mẫu giờ đến, lưu MySQL, kiểm ngày/trạng thái/404/giờ sai | Sớm 07:55, trễ 09:15 và 10:45 được; 24:00/sai định dạng ->400; khác ngày/sai trạng thái ->409 |
| 4.2 Đổi lịch có phí | Hoàn thành; tính báo trước theo ngày cũ, giữ bác sĩ/phí khám | >=3 ngày miễn phí, 1 ngày #4 ->35.000, 2 ngày #6 ->38.000, đúng hôm nay #1 ->45.000 |
| 4.2 Giới hạn và trùng slot | Hoàn thành; lần thứ hai được, lần thứ ba bị từ chối; chỉ trạng thái giữ chỗ mới chặn | Trùng #4 ->409; slot #7 CANCELLED cho #6 sử dụng; BOOKED quá khứ ->409 |
| 4.2 Ngày/giờ mới | Hoàn thành kiểm định dạng, ngày thật, TODAY+1..14, slot và không trùng lịch cũ | +14 2027-01-06 16:30 được; +15, hôm nay, 30/02, giờ trưa, 09:15 ->400 |
| 4.2 Lịch sử MySQL và React | Hoàn thành entity có FK, transaction, API chi tiết và phần lịch sử | Đọc lại HTTP và reload UI vẫn còn; so sánh JSON trước/sau restart backend giống nhau |
| 4.3 Hoàn tất khám | Hoàn thành; chỉ CHECKED_IN, phí dịch vụ nguyên >=0, lưu đủ số tiền/ngày/trạng thái | Không mã #3 ->200.000; phí sai/mã sai ->400; sai trạng thái ->409; 404 đúng |
| 4.3 HEALTH10 | Hoàn thành, phân biệt hoa thường, không trim, round trước cap 50.000 | #9 dịch vụ150.000 ->giảm34.000/tổng301.000; #3 dịch vụ400.000 ->giảm50.000/tổng550.000 |
| 4.3 Không giảm phí đổi lịch | Hoàn thành | Phí khám185.000+đổi35.000+dịch vụ150.000 ->giảm34.000/tổng336.000 |
| 4.3 Quyết định ca trễ >15 phút | Ghi câu hỏi/quyết định/lý do/ca kiểm trước triển khai | #12 đến10:50 ->409, không thay đổi giờ đến/phí/trạng thái; đổi lịch tiếp theo thu45.000 |
| 4.3 Báo cáo | Hoàn thành API và bảng React; mọi bác sĩ tăng dần ID; ngày hẹn gồm hai đầu | Kỳ05..22/12 doanh thu theo ID: 0;459.000;250.000;580.000;250.000;368.000. Kỳ rỗng mọi số0; ngày sai/thiếu/đảo ->400 |
| Chức năng ban đầu | Giữ đặt lịch, lấy phí bác sĩ, chặn trùng, lọc trạng thái | Đặt201, trùng409, slot sai400; hai yêu cầu đồng thời nhận201 và409 |
| Giao diện và build | Hoàn thành tiếng Việt, biểu mẫu, loading, lỗi/thành công, lịch sử, khoản tiền và báo cáo | Chrome desktop1440/mobile390; không tràn ngang toàn trang, Console không lỗi; npm run build thành công |
| 4.4 Phản biện mã agent | Đúng ba lỗi, nêu ví dụ và cách sửa | Bảng mục5 submission.md; sample-agent.diff nguyên bản |
| 4.5 Chuẩn bị và Git | Có AGENTS/SPECIFICATION/PLAN trước commit mã; starter nguyên bản, các commit tiến độ | Nhật ký Git và diff thống kê trong phiếu nộp; không track .env/build/node_modules |

## Bằng chứng có thể chạy lại

- `tests/api_integration.py`: 82 yêu cầu HTTP có assert + hai yêu cầu đặt đồng thời, kết nối MySQL thật. Lưu đầu vào và toàn bộ phản hồi ở `docs/evidence/api-results.json`.
- JUnit: 26 ca, 0 lỗi/0 bỏ qua; kiểm phép làm tròn với nhiều số tiền, ngày không thật, giờ đồng hồ và slot biên.
- `tests/browser.mjs`: luồng đặt/check-in/hoàn tất/đổi lịch/lịch sử reload/báo cáo; Chrome không có lỗi Console. `docs/evidence/browser-results.json` và ảnh desktop/mobile/history.
- `docs/evidence/history-before-restart.json` và `history-after-restart.json`: lịch #6 và lịch sử giống nhau sau restart JVM.
- Dữ liệu khác mẫu về phí: phí khám215.000+dịch vụ107.500+phíđổi17.000 ->giảm32.000 và tổng307.500. Mã production dùng dữ liệu DB, không phụ thuộc ID hay giá mẫu.
- Bản `init.sql` gốc được nạp nguyên vẹn trên MySQL thử riêng; bảng lịch sử được Hibernate tạo sau khởi động.

## Phần người nộp cần bổ sung

Họ tên, lớp, repository GitHub theo cú pháp `[Tên Lớp]_AIDD_Hackathon01`, đẩy Git lên tài khoản của mình rồi nộp link trên hệ thống thi. Chưa thực hiện các bước này vì chưa có thông tin hoặc tài khoản đích. IDE đang dùng trong phiên là Codex; yêu cầu dùng Antigravity IDE của kỳ thi cần người dự thi tự đáp ứng, không ghi nhận giả là đã dùng.

Máy hiện có JDK17 và JDK25; build được chạy bằng JDK17. MySQL3306 không bị thay đổi. Phiên kiểm tra dùng MySQL3307 riêng và kết nối bằng biến môi trường của backend; `.env` cá nhân vẫn không đưa vào Git.
