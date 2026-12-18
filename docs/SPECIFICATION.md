# Đặc tả ClinicQ - đề 07

Tài liệu được tạo trước khi triển khai. Nguồn yêu cầu: đề bài 11 trang, mục 3 và 4.1-4.5.

## 1. Quy ước chung

- Ngày nghiệp vụ đọc từ cấu hình, mặc định và dữ liệu kiểm tra: 2026-12-23; không dùng ngày máy.
- Lượt khám 30 phút; giờ bắt đầu 08:00-11:30 hoặc 13:30-16:30, phút 00/30.
- BOOKED, CHECKED_IN, COMPLETED giữ khung giờ; CANCELLED không giữ. Phí khám chụp tại lúc đặt, không cập nhật theo giá bác sĩ sau đó.
- Ngày phải đúng YYYY-MM-DD và có thật; giờ HH:mm phải là giờ đồng hồ thật, không chấp nhận 24:00.
- Tiền VND nguyên. Làm tròn nửa lên: 34.500 -> 35.000; 32.250 -> 32.000. Tính trung gian bằng long/BigDecimal để tránh tràn số; từ chối khoản tiền vượt sức chứa cột INT bằng 400.
- 400: dữ liệu không hợp lệ; 404: ID không có; 409: trạng thái hoặc quy tắc bị vi phạm. Mọi lỗi trả `{ "error": "..." }`.

## 2. Tìm và check-in (4.1)

`GET /api/appointments?status=&patient=&specialty=` trả `{appointments: [...]}` tăng dần id. Patient trim hai đầu rồi so sánh không phân biệt hoa thường; rỗng/toàn dấu cách bỏ lọc. Các bộ lọc kết hợp AND. Specialty chỉ GENERAL, PEDIATRICS, DERMATOLOGY hoặc rỗng; giá trị khác 400.

`POST /api/appointments/{id}/check-in` nhận `{arrivalTime: "HH:mm"}`. Chỉ BOOKED và ngày hẹn bằng TODAY (khác -> 409), ID không có -> 404. Giờ thiếu/sai -> 400. Đến sớm, đúng giờ hoặc trễ đúng 15 phút đều thành CHECKED_IN và lưu arrivalTime.

### Quyết định nghiệp vụ: trễ quá 15 phút (4.3)

- **Câu hỏi:** bệnh nhân đến quá 15 phút có được check-in, chuyển trạng thái gì, thu phí gì, lễ tân làm gì tiếp?
- **Quyết định:** từ chối bằng 409; giữ BOOKED; không lưu giờ đến, không tự huỷ và không thêm phí. Lễ tân dùng Đổi lịch để chọn ngày mới, áp dụng phí đổi lịch hiện hành (30% nếu đổi đúng ngày hẹn).
- **Lý do:** tránh chen vào lượt khám tiếp theo và tránh tự huỷ quyền đặt lịch của bệnh nhân. Phí chỉ phát sinh khi đổi lịch thành công.
- **Ca kiểm:** #12 hẹn 10:30, đến 10:50 -> 409, vẫn BOOKED, arrivalTime=null, phí không đổi; sau đó đổi sang ngày hợp lệ -> thu 45.000. Đến 10:45 -> được check-in (kiểm trên dữ liệu độc lập).

## 3. Đổi lịch và lịch sử (4.2)

`POST /api/appointments/{id}/reschedule` nhận `{newDate, newStartTime}`; trả `{appointment, fee, history}`. `GET /api/appointments/{id}` trả `{appointment, history}`.

- Chỉ BOOKED, ngày hẹn cũ >= TODAY, số lần đã đổi < 2; vi phạm 409. Lần thứ hai được, lần thứ ba bị chặn.
- TODAY < ngày mới <= TODAY+14, đúng định dạng/ngày thực. Giờ mới phải là slot hợp lệ. Không được trùng hoàn toàn ngày/giờ cũ. Sai -> 400.
- Giữ bác sĩ và phí khám. Chặn lịch giữ slot của cùng bác sĩ -> 409; cho sử dụng slot CANCELLED hoặc cùng slot của bác sĩ khác.
- Báo trước tính từ ngày hẹn **cũ** trừ TODAY: >=3 ngày miễn phí; 1-2 ngày 15%; 0 ngày 30%. Tính và làm tròn riêng từng lần, tăng count, cộng phí.
- Transaction lưu lịch và bảng `reschedule_logs`: appointment_id (FK), ngày/giờ cũ và mới, fee, created_at (ngày nghiệp vụ). Lịch sử tăng dần id và còn sau reload/restart.
- Dữ liệu mẫu có count/fee trước đó nhưng không có chi tiết lịch sử: không tự dựng lịch sử giả cho dữ liệu seed.

## 4. Hoàn tất và báo cáo (4.3)

`POST /api/appointments/{id}/complete` nhận `{serviceFee?, discountCode?}`, trả `{appointment}`.

- Chỉ CHECKED_IN; sai trạng thái 409; không có 404. Không gửi body hoặc không gửi serviceFee -> 0. Khi gửi serviceFee phải là JSON number nguyên >=0; null, chuỗi, boolean, số lẻ, âm hoặc quá lớn -> 400.
- Không gửi discountCode hoặc gửi chuỗi rỗng -> không giảm. Khi có mã chỉ nhận đúng `HEALTH10`, không trim, không đổi hoa thường; null/kiểu khác/mã khác -> 400.
- Giảm = min(50.000, round1000((consultationFee+serviceFee)*10%)). Không giảm rescheduleFee.
- Tổng = consultationFee+rescheduleFee+serviceFee-discountAmount. Lưu toàn bộ thành phần, COMPLETED, completedDate=TODAY. Check-in/đổi/hoàn tất lại -> 409.
- `GET /api/reports/doctors?from=YYYY-MM-DD&to=YYYY-MM-DD`: bắt buộc hai ngày hợp lệ, from<=to, sai 400. Trả `{from,to,doctors:[{doctorId,doctorName,specialty,completedCount,cancelledCount,revenue}]}`.
- Chọn theo **appointmentDate**, gồm hai đầu; đủ mọi bác sĩ tăng dần id, kể cả toàn 0. COMPLETED cộng số lượt và totalAmount; CANCELLED cộng số huỷ; hai trạng thái còn lại không tính. Không xếp hạng. Doanh thu cộng bằng long.

## 5. Giao diện và phạm vi

Giữ biểu mẫu đặt lịch, bộ lọc trạng thái và bảng; bổ sung chuyên khoa, các biểu mẫu check-in/đổi lịch/hoàn tất, chi tiết lịch sử và bảng báo cáo. Hiển thị phí đổi hiện tại, số lần đổi, các khoản tiền, phản hồi thành công/lỗi; ngăn gửi lặp khi đang xử lý. Không dùng prompt/alert cho nghiệp vụ.

Không làm: đăng nhập/phân quyền, thêm/xoá bác sĩ, huỷ lịch mới, mã giảm giá mới, thanh toán trực tuyến, xếp hạng, thay dữ liệu seed hoặc tự dựng dữ liệu theo id mẫu. Không tự tạo tài khoản/GitHub repo hay nộp lên hệ thống thi khi chưa biết lớp và tài khoản.
