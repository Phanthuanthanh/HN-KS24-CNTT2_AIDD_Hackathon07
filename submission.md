# PHIẾU NỘP BÀI - HACKATHON 01

- **Mã đề:** 07
- **Họ tên / lớp:** Chưa được cung cấp, người nộp bổ sung.
- **Repository GitHub:** Chưa xuất bản; cần đích `[Tên Lớp]_AIDD_Hackathon01`.
- **Hệ điều hành:** Windows.
- **Runtime kiểm tra:** Java17, MySQL8.0.45, Node.js22.19.0, npm10.9.3, React18/Vite5.
- **IDE sử dụng thực tế:** Codex. Người dự thi cần tự đáp ứng yêu cầu Antigravity IDE; không xác nhận giả.

## 1. Tài liệu chuẩn bị trước khi triển khai - 4.5

Commit9ebe387 giữ starter nguyên bản; ee1324b thêm tài liệu trước commit backend6420eaf và frontend4f53bff:

- `AGENTS.md`: quy ước runtime, dữ liệu, phạm vi, lỗi, transaction/khoá và Git.
- `docs/SPECIFICATION.md`: nghiệp vụ, trường hợp biên và phạm vi không làm.
- `docs/PLAN.md`: từng bước triển khai và cách kiểm.
- Quyết định trễ>15 phút tại **SPECIFICATION mục2 / Quyết định nghiệp vụ**: từ chối409, giữ BOOKED, không lưu giờ đến/không thêm phí; lễ tân dùng đổi lịch. Có câu hỏi, quyết định, lý do và ca kiểm#12.

## 2. Bằng chứng chạy thật - 4.1

Đã chạy từ gốc repository:

```powershell
python tests/api_integration.py
node tests/browser.mjs
```

API test gọi HTTP thật tới Spring Boot8080/MySQL3307 riêng, không mock repository. Mỗi nhóm mutation phục hồi seed nên cùng ID có thể kiểm lại ở trạng thái đầu. MySQL thử khởi tạo trong `../tmp/mysql-data` bằng mysqld8 với initialize-insecure, bind127.0.0.1/port3307/mysqlxOFF; đã nạp nguyên init.sql và Hibernate tự tạo bảng lịch sử. Không sửa MySQL3306 đang có. Backend dùng biến môi trường trỏ CSDL thử.

Các bảng sau sinh trực tiếp từ phản hồi thực trong `docs/evidence/api-results.json`:

| Request | JSON đầu vào | HTTP | Kết quả thực |
|---|---|---:|---|
| GET /api/appointments?patient=nguyen | null | 200 | ids=[1, 8, 19] |
| GET /api/appointments?patient=%20Nguyen | null | 200 | ids=[1, 8, 19] |
| GET /api/appointments?patient=NGUYEN%20 | null | 200 | ids=[1, 8, 19] |
| GET /api/appointments?patient=%20%20 | null | 200 | ids=[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22] |
| GET /api/appointments?patient=nguyen&status=BOOKED&specialty=GENERAL | null | 200 | ids=[1] |
| GET /api/appointments?specialty=INVALID | null | 400 | Invalid specialty filter |
| GET /api/appointments?status=INVALID | null | 400 | Invalid status filter |
| POST /api/appointments/1/check-in | {"arrivalTime": "07:55"} | 200 | {"id":1,"status":"CHECKED_IN","appointmentDate":"2026-12-23","startTime":"08:00","arrivalTime":"07:55","rescheduleCount":0,"rescheduleFee":0,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null} |
| POST /api/appointments/2/check-in | {"arrivalTime": "09:15"} | 200 | {"id":2,"status":"CHECKED_IN","appointmentDate":"2026-12-23","startTime":"09:00","arrivalTime":"09:15","rescheduleCount":0,"rescheduleFee":0,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null} |
| POST /api/appointments/12/check-in | {"arrivalTime": "10:45"} | 200 | {"id":12,"status":"CHECKED_IN","appointmentDate":"2026-12-23","startTime":"10:30","arrivalTime":"10:45","rescheduleCount":0,"rescheduleFee":0,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null} |
| POST /api/appointments/1/check-in | {"arrivalTime": "08:00"} | 409 | Only BOOKED appointments are allowed |
| POST /api/appointments/4/check-in | {"arrivalTime": "08:00"} | 409 | Check-in is only allowed on the appointment date |
| POST /api/appointments/99999/check-in | {"arrivalTime": "08:00"} | 404 | Appointment not found |
| POST /api/appointments/1/check-in | null | 400 | arrivalTime must be a valid HH:mm time |
| POST /api/appointments/1/check-in | {} | 400 | arrivalTime must be a valid HH:mm time |
| POST /api/appointments/1/check-in | {"arrivalTime": "24:00"} | 400 | arrivalTime is not a valid time |
| POST /api/appointments/1/check-in | {"arrivalTime": "09:60"} | 400 | arrivalTime is not a valid time |
| POST /api/appointments/1/check-in | {"arrivalTime": "9:00"} | 400 | arrivalTime must be a valid HH:mm time |
| POST /api/appointments/1/check-in | {"arrivalTime": "08:00:00"} | 400 | arrivalTime must be a valid HH:mm time |
| POST /api/appointments/12/check-in | {"arrivalTime": "10:50"} | 409 | Arrival is over 15 minutes late. Please reschedule; no check-in fee charged. |
| POST /api/appointments/3/check-in | {} | 409 | Only BOOKED appointments are allowed |
| POST /api/appointments | {"doctorId": 1, "patientName": "Regression patient", "appointmentDate": "2026-12-28", "startTime": "11:30"} | 201 | {"id":29,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"11:30","arrivalTime":null,"rescheduleCount":0,"rescheduleFee":0,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null} |
| POST /api/appointments | {"doctorId": 1, "patientName": "Regression patient", "appointmentDate": "2026-12-28", "startTime": "11:30"} | 409 | Doctor already has an appointment in this slot |
| POST /api/appointments | {"doctorId": 1, "patientName": "Regression patient", "appointmentDate": "2026-12-28", "startTime": "12:00"} | 400 | startTime must be a slot at :00 or :30, 08:00-11:30 or 13:30-16:30 |
| POST /api/appointments | {"doctorId": 1, "patientName": "Regression patient", "appointmentDate": "2026-12-28", "startTime": "13:00"} | 400 | startTime must be a slot at :00 or :30, 08:00-11:30 or 13:30-16:30 |
| POST /api/appointments | {"doctorId": 1, "patientName": "Regression patient", "appointmentDate": "2026-12-28", "startTime": "09:15"} | 400 | startTime must be a slot at :00 or :30, 08:00-11:30 or 13:30-16:30 |
| POST /api/appointments | {"doctorId": 1, "patientName": "Regression patient", "appointmentDate": "2026-12-28", "startTime": "24:00"} | 400 | startTime is not a valid time |

UI: tìm `  NGUYEN  ` được3 dòng, thêm GENERAL còn1. Đặt bệnh nhân thử, check-in10:55 cho hẹn11:00, hoàn tất thành công. Không lỗi Console. Phản hồi lỗi hiển thị ngay trên biểu mẫu.

## 3. Bằng chứng chạy thật - 4.2

| Request | JSON đầu vào | HTTP | Kết quả thực |
|---|---|---:|---|
| GET /api/appointments/12 | null | 200 | {"id":12,"status":"BOOKED","appointmentDate":"2026-12-23","startTime":"10:30","arrivalTime":null,"rescheduleCount":0,"rescheduleFee":0,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; history=0 |
| POST /api/appointments/12/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 200 | {"id":12,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"09:30","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":45000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=45000; history=1 |
| POST /api/appointments/5/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 200 | {"id":5,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"09:30","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":0,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=0; history=1 |
| POST /api/appointments/4/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 200 | {"id":4,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"09:30","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":35000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=35000; history=1 |
| POST /api/appointments/6/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 200 | {"id":6,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"09:30","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":38000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=38000; history=1 |
| POST /api/appointments/1/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 200 | {"id":1,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"09:30","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":45000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=45000; history=1 |
| POST /api/appointments/5/reschedule | {"newDate": "2026-12-24", "newStartTime": "09:00"} | 409 | Doctor already has an appointment in this slot |
| POST /api/appointments/6/reschedule | {"newDate": "2026-12-27", "newStartTime": "14:00"} | 200 | {"id":6,"status":"BOOKED","appointmentDate":"2026-12-27","startTime":"14:00","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":38000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=38000; history=1 |
| POST /api/appointments/6/reschedule | {"newDate": "2026-12-28", "newStartTime": "14:00"} | 200 | {"id":6,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"14:00","arrivalTime":null,"rescheduleCount":2,"rescheduleFee":38000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=0; history=2 |
| POST /api/appointments/6/reschedule | {"newDate": "2026-12-29", "newStartTime": "14:00"} | 409 | Maximum reschedule limit (2) reached |
| GET /api/appointments/6 | null | 200 | {"id":6,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"14:00","arrivalTime":null,"rescheduleCount":2,"rescheduleFee":38000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; history=2 |
| POST /api/appointments/8/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 409 | Maximum reschedule limit (2) reached |
| POST /api/appointments/10/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 409 | The appointment date has already passed |
| POST /api/appointments/99999/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 404 | Appointment not found |
| POST /api/appointments/3/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 409 | Only BOOKED appointments are allowed |
| POST /api/appointments/7/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 409 | Only BOOKED appointments are allowed |
| POST /api/appointments/13/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 409 | Only BOOKED appointments are allowed |
| POST /api/appointments/11/reschedule | {"newDate": "2026-12-23", "newStartTime": "09:00"} | 400 | newDate must be within tomorrow and 14 days after today |
| POST /api/appointments/11/reschedule | {"newDate": "2027-01-07", "newStartTime": "09:00"} | 400 | newDate must be within tomorrow and 14 days after today |
| POST /api/appointments/11/reschedule | {"newDate": "2026-02-30", "newStartTime": "09:00"} | 400 | newDate is not a valid calendar date |
| POST /api/appointments/11/reschedule | {"newDate": "2026-1-01", "newStartTime": "09:00"} | 400 | newDate must be a valid YYYY-MM-DD date |
| POST /api/appointments/11/reschedule | {"newDate": "2026-12-29", "newStartTime": "08:00"} | 400 | New date and time are unchanged |
| POST /api/appointments/11/reschedule | {"newDate": "2026-12-28", "newStartTime": "12:00"} | 400 | newStartTime must be a slot at :00 or :30, 08:00-11:30 or 13:30-16:30 |
| POST /api/appointments/11/reschedule | {"newDate": "2026-12-28", "newStartTime": "13:00"} | 400 | newStartTime must be a slot at :00 or :30, 08:00-11:30 or 13:30-16:30 |
| POST /api/appointments/11/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:15"} | 400 | newStartTime must be a slot at :00 or :30, 08:00-11:30 or 13:30-16:30 |
| POST /api/appointments/11/reschedule | {"newDate": "2026-12-28", "newStartTime": "17:00"} | 400 | newStartTime must be a slot at :00 or :30, 08:00-11:30 or 13:30-16:30 |
| POST /api/appointments/11/reschedule | {"newDate": "2027-01-06", "newStartTime": "16:30"} | 200 | {"id":11,"status":"BOOKED","appointmentDate":"2027-01-06","startTime":"16:30","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":0,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=0; history=1 |
| POST /api/appointments/3/reschedule | {} | 409 | Only BOOKED appointments are allowed |
| POST /api/appointments/4/reschedule | {"newDate": "2026-12-28", "newStartTime": "09:30"} | 200 | {"id":4,"status":"BOOKED","appointmentDate":"2026-12-28","startTime":"09:30","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":35000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=35000; history=1 |
| POST /api/appointments/6/reschedule | {"newDate": "2026-12-27", "newStartTime": "14:00"} | 200 | {"id":6,"status":"BOOKED","appointmentDate":"2026-12-27","startTime":"14:00","arrivalTime":null,"rescheduleCount":1,"rescheduleFee":38000,"serviceFee":0,"discountAmount":0,"totalAmount":0,"completedDate":null}; fee=38000; history=1 |

Phản hồi gồm appointment, fee, history. Đổi lịch và lịch sử lưu cùng transaction, FK thật trong MySQL. HTTP đọc lại đủ2 lần đổi; UI đổi#5, reload vẫn xem được lịch sử. Đã dừng đúng JVM dự án và khởi động lại JAR mới; lịch#6 và lịch sử trước/sau giống nhau: `history-before-restart.json` / `history-after-restart.json`.

## 4. Bằng chứng chạy thật - 4.3

| Request | JSON đầu vào | HTTP | Kết quả thực |
|---|---|---:|---|
| POST /api/appointments/3/complete | {"serviceFee": -1} | 400 | serviceFee must be a non-negative integer VND amount |
| POST /api/appointments/3/complete | {"serviceFee": "100"} | 400 | serviceFee must be a non-negative integer VND amount |
| POST /api/appointments/3/complete | {"serviceFee": 1.5} | 400 | serviceFee must be a non-negative integer VND amount |
| POST /api/appointments/3/complete | {"serviceFee": true} | 400 | serviceFee must be a non-negative integer VND amount |
| POST /api/appointments/3/complete | {"serviceFee": null} | 400 | serviceFee must be a non-negative integer VND amount |
| POST /api/appointments/3/complete | {"discountCode": "health10"} | 400 | Invalid discountCode; expected HEALTH10 |
| POST /api/appointments/3/complete | {"discountCode": " HEALTH10"} | 400 | Invalid discountCode; expected HEALTH10 |
| POST /api/appointments/3/complete | {"discountCode": "VIP50"} | 400 | Invalid discountCode; expected HEALTH10 |
| POST /api/appointments/3/complete | {"discountCode": null} | 400 | discountCode must be a string |
| POST /api/appointments/3/complete | {"serviceFee": 2147483647} | 400 | totalAmount is too large |
| POST /api/appointments/1/complete | {} | 409 | Only CHECKED_IN appointments are allowed |
| POST /api/appointments/99999/complete | {} | 404 | Appointment not found |
| POST /api/appointments/3/complete | {} | 200 | {"id":3,"status":"COMPLETED","appointmentDate":"2026-12-23","startTime":"08:30","arrivalTime":"08:20","rescheduleCount":0,"rescheduleFee":0,"serviceFee":0,"discountAmount":0,"totalAmount":200000,"completedDate":"2026-12-23"} |
| POST /api/appointments/3/complete | {} | 409 | Only CHECKED_IN appointments are allowed |
| POST /api/appointments/9/complete | {"serviceFee": 150000, "discountCode": "HEALTH10"} | 200 | {"id":9,"status":"COMPLETED","appointmentDate":"2026-12-23","startTime":"13:30","arrivalTime":"13:25","rescheduleCount":0,"rescheduleFee":0,"serviceFee":150000,"discountAmount":34000,"totalAmount":301000,"completedDate":"2026-12-23"} |
| POST /api/appointments/3/complete | {"serviceFee": 400000, "discountCode": "HEALTH10"} | 200 | {"id":3,"status":"COMPLETED","appointmentDate":"2026-12-23","startTime":"08:30","arrivalTime":"08:20","rescheduleCount":0,"rescheduleFee":0,"serviceFee":400000,"discountAmount":50000,"totalAmount":550000,"completedDate":"2026-12-23"} |
| POST /api/appointments/9/complete | {"serviceFee": 150000, "discountCode": "HEALTH10"} | 200 | {"id":9,"status":"COMPLETED","appointmentDate":"2026-12-23","startTime":"13:30","arrivalTime":"13:25","rescheduleCount":0,"rescheduleFee":35000,"serviceFee":150000,"discountAmount":34000,"totalAmount":336000,"completedDate":"2026-12-23"} |
| GET /api/reports/doctors?from=2026-12-05&to=2026-12-22 | null | 200 | [{"cancelledCount":1,"doctorName":"Nguyen Thi Lan","revenue":0,"completedCount":0,"doctorId":1,"specialty":"GENERAL"},{"cancelledCount":0,"doctorName":"Tran Van Hung","revenue":459000,"completedCount":2,"doctorId":2,"specialty":"GENERAL"},{"cancelledCount":1,"doctorName":"Le Minh Tuan","revenue":250000,"completedCount":1,"doctorId":3,"specialty":"PEDIATRICS"},{"cancelledCount":0,"doctorName":"Pham Thu Trang","revenue":580000,"completedCount":1,"doctorId":4,"specialty":"PEDIATRICS"},{"cancelledCount":0,"doctorName":"Hoang Duc Minh","revenue":250000,"completedCount":1,"doctorId":5,"specialty":"DERMATOLOGY"},{"cancelledCount":0,"doctorName":"Vo Ngoc Anh","revenue":368000,"completedCount":1,"doctorId":6,"specialty":"DERMATOLOGY"}] |
| GET /api/reports/doctors?from=2027-01-01&to=2027-01-01 | null | 200 | [{"cancelledCount":0,"doctorName":"Nguyen Thi Lan","revenue":0,"completedCount":0,"doctorId":1,"specialty":"GENERAL"},{"cancelledCount":0,"doctorName":"Tran Van Hung","revenue":0,"completedCount":0,"doctorId":2,"specialty":"GENERAL"},{"cancelledCount":0,"doctorName":"Le Minh Tuan","revenue":0,"completedCount":0,"doctorId":3,"specialty":"PEDIATRICS"},{"cancelledCount":0,"doctorName":"Pham Thu Trang","revenue":0,"completedCount":0,"doctorId":4,"specialty":"PEDIATRICS"},{"cancelledCount":0,"doctorName":"Hoang Duc Minh","revenue":0,"completedCount":0,"doctorId":5,"specialty":"DERMATOLOGY"},{"cancelledCount":0,"doctorName":"Vo Ngoc Anh","revenue":0,"completedCount":0,"doctorId":6,"specialty":"DERMATOLOGY"}] |
| GET /api/reports/doctors? | null | 400 | from must be a valid YYYY-MM-DD date |
| GET /api/reports/doctors?from=2026-12-01 | null | 400 | to must be a valid YYYY-MM-DD date |
| GET /api/reports/doctors?from=2026-02-30&to=2026-12-23 | null | 400 | from is not a valid calendar date |
| GET /api/reports/doctors?from=2026-12-24&to=2026-12-23 | null | 400 | from must not be after to |
| GET /api/reports/doctors?from=2026-12-05&to=2026-12-05 | null | 200 | [{"cancelledCount":0,"doctorName":"Nguyen Thi Lan","revenue":0,"completedCount":0,"doctorId":1,"specialty":"GENERAL"},{"cancelledCount":0,"doctorName":"Tran Van Hung","revenue":185000,"completedCount":1,"doctorId":2,"specialty":"GENERAL"},{"cancelledCount":0,"doctorName":"Le Minh Tuan","revenue":0,"completedCount":0,"doctorId":3,"specialty":"PEDIATRICS"},{"cancelledCount":0,"doctorName":"Pham Thu Trang","revenue":0,"completedCount":0,"doctorId":4,"specialty":"PEDIATRICS"},{"cancelledCount":0,"doctorName":"Hoang Duc Minh","revenue":0,"completedCount":0,"doctorId":5,"specialty":"DERMATOLOGY"},{"cancelledCount":0,"doctorName":"Vo Ngoc Anh","revenue":0,"completedCount":0,"doctorId":6,"specialty":"DERMATOLOGY"}] |
| POST /api/appointments/9/complete | {"serviceFee": 107500, "discountCode": "HEALTH10"} | 200 | {"id":9,"status":"COMPLETED","appointmentDate":"2026-12-23","startTime":"13:30","arrivalTime":"13:25","rescheduleCount":0,"rescheduleFee":17000,"serviceFee":107500,"discountAmount":32000,"totalAmount":307500,"completedDate":"2026-12-23"} |

Kết quả script: **ALL PASS: 82 HTTP requests + concurrent booking**. Hai request đặt cùng slot đồng thời nhận201 và409.

JUnit:26 ca, failures0/errors0/skipped0. Kiểm phép làm tròn nhiều số tiền, ngày thật/định dạng, giờ/slot biên. Chrome UI test đạt tạo/check-in/hoàn tất/đổi lịch/lịch sử reload/báo cáo/mobile, không tràn ngang toàn trang và không lỗi Console. Xem `docs/evidence/browser-results.json` và desktop.png/mobile.png/history.png.

Báo cáo seed từ2026-12-05 đến2026-12-22:

| Bác sĩ ID | Khám xong | Huỷ | Doanh thu |
|---|---:|---:|---:|
| 1 | 0 | 1 | 0 |
| 2 | 2 | 0 | 459000 |
| 3 | 1 | 1 | 250000 |
| 4 | 1 | 0 | 580000 |
| 5 | 1 | 0 | 250000 |
| 6 | 1 | 0 | 368000 |

Kỳ rỗng vẫn trả đủ6 bác sĩ với số0. Đổi completed_date#22 sang2027-01-01 rồi báo cáo đúng2026-12-05 vẫn thu185000: chọn theo appointmentDate, gồm hai đầu. BOOKED/CHECKED_IN không cộng vào số liệu.

## 5. Phản biện mã agent - 4.4

Giữ nguyên sample-agent.diff, không áp dụng trực tiếp. Đúng ba lỗi:

| STT | Đoạn mã lỗi | Hậu quả/ví dụ thực với seed | Cách sửa |
|---|---|---|---|
| 1 | `getRescheduleCount() > MAX_RESCHEDULE_COUNT` | #8 count2 nhưng2>2 sai, lần thứ3 vẫn được; chỉ count3 mới chặn. | Dùng `>=2` trước mutation; count1 được đổi lần2, count2 trả409. Đã kiểm #6 lần2 được/lần3 bị chặn và #8 bị chặn. |
| 2 | `findByDoctorIdAndAppointmentDateAndStartTime(...).anyMatch(...)` không lọc status | Đổi#6 sang2026-12-27 14:00 bị409 vì gặp#7 dù#7 CANCELLED, trái quy tắc không giữ slot. | Chỉ tìm BOOKED/CHECKED_IN/COMPLETED, bỏ chính lịch đang đổi. Đã kiểm#6 dùng slot#7 thành công. |
| 3 | `consultationFee * percent / 100 / 1000 * 1000` | Chia nguyên cắt phần lẻ: #4 giá230000*15%=34500 bị tính34000, thiếu1000. | Tính không tràn, HALF_UP đến1000:34500->35000,32250->32000; tính riêng mỗi lần rồi cộng. Đã kiểm#4 trả35000 và JUnit nhiều số tiền. |

## 6. Git, phạm vi và build - 4.5

Gốc Git là `starter-kit/`. Commit đầu giữ nguyên starter. Có các commit chuẩn bị, backend, frontend và kiểm chứng. `git diff 9ebe387 -- sample-agent.diff clinicq-booking/database/init.sql` rỗng: hai tệp không đổi.

Kết quả chụp tại commit `19e3465` trước commit lưu bản ghi này; commit sau chỉ bổ sung thống kê vào tài liệu. Kiểm tra status lần cuối sau commit bàn giao cũng rỗng.

```text
git log --oneline
19e3465 docs: record successful original wrapper build and startup evidence
3a801eb test: verify MySQL workflows and browser integration, document handover
4f53bff feat: add reception workflows, history and reports to React
6420eaf feat: implement validated appointment workflows and persistent history
ee1324b docs: specify requirements, late arrival policy and verification plan
9ebe387 chore: preserve unmodified starter kit

git diff --stat 9ebe387 HEAD
 .gitignore                                         |    5 +
 AGENTS.md                                          |   16 +
 README.md                                          |   76 +
 .../main/java/com/clinicq/config/CorsConfig.java   |    2 +-
 .../clinicq/controller/AppointmentController.java  |   23 +-
 .../com/clinicq/controller/ReportController.java   |   14 +
 .../main/java/com/clinicq/dto/CheckInRequest.java  |    3 +
 .../java/com/clinicq/dto/RescheduleRequest.java    |    3 +
 .../clinicq/exception/GlobalExceptionHandler.java  |    6 +
 .../main/java/com/clinicq/model/RescheduleLog.java |   57 +
 .../clinicq/repository/AppointmentRepository.java  |   11 +
 .../com/clinicq/repository/DoctorRepository.java   |    9 +
 .../repository/RescheduleLogRepository.java        |    9 +
 .../com/clinicq/service/AppointmentService.java    |  137 +-
 .../clinicq/service/AppointmentServiceTest.java    |   32 +
 clinicq-booking/frontend/index.html                |    1 +
 clinicq-booking/frontend/public/favicon.svg        |    1 +
 clinicq-booking/frontend/src/App.jsx               |  771 ++++++-
 .../frontend/src/api/appointmentsApi.js            |   26 +-
 clinicq-booking/frontend/src/styles.css            |  378 +++-
 docs/COMPLETION_REPORT.md                          |   37 +
 docs/PLAN.md                                       |   11 +
 docs/SPECIFICATION.md                              |   53 +
 docs/evidence/api-results.json                     | 2365 ++++++++++++++++++++
 docs/evidence/backend-build.txt                    |   12 +
 docs/evidence/backend-startup.txt                  |   40 +
 docs/evidence/backend-tests.xml                    |   32 +
 docs/evidence/browser-results.json                 |   15 +
 docs/evidence/desktop.png                          |  Bin 0 -> 269620 bytes
 docs/evidence/frontend-build.txt                   |   13 +
 docs/evidence/history-after-restart.json           |   35 +
 docs/evidence/history-before-restart.json          |   35 +
 docs/evidence/history.png                          |  Bin 0 -> 276105 bytes
 docs/evidence/mobile.png                           |  Bin 0 -> 206670 bytes
 submission.md                                      |  216 +-
 tests/api_integration.py                           |  105 +
 tests/browser.mjs                                  |   38 +
 37 files changed, 4367 insertions(+), 220 deletions(-)

git status --short
(empty output: clean)

Protected original files: unchanged. No .env/build/node_modules tracked.
```

Gradle wrapper8.10.2 gốc + Java17: `gradlew.bat test bootJar` thành công (exit0). `gradlew.bat bootRun` khởi động thành công cổng8080, health trả TODAY2026-12-23. Kết nối CSDL thử bằng DB_URL3307 và đối số `--spring.datasource.password=` vì biến môi trường rỗng bị PowerShell bỏ, trong khi .env gốc vẫn chứa mật khẩu mẫu. Bằng chứng: backend-build.txt, backend-startup.txt, frontend-build.txt.

Phạm vi: backend/frontend4.1-4.3, CORS loopback, favicon để Console sạch; test/tài liệu/bằng chứng. Không sửa seed, diff mẫu, TODAY hay stack. Không track .env, build, .gradle, node_modules, dist. Các asset build không đưa vào Git.

Thông tin cá nhân, GitHub và nộp hệ thống thi chưa thực hiện do chưa có đích/tài khoản. Mã và tài liệu đã hoàn thành cục bộ; README hướng dẫn chạy lại, docs/COMPLETION_REPORT.md đối chiếu từng yêu cầu.
