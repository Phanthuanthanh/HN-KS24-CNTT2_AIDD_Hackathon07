# ClinicQ - Hackathon 01, đề 07

**Phan Thuận Thành** · HN-KS24-CNTT2

Ứng dụng quản lý lịch khám: Java 17 / Spring Boot 3 / MySQL 8, React 18 / Vite. Đã triển khai tìm tên và chuyên khoa, check-in, đổi lịch có phí và lịch sử, hoàn tất khám với HEALTH10, báo cáo theo bác sĩ.

- [Phiếu nộp bài và bằng chứng](submission.md)
- [Báo cáo đối chiếu yêu cầu](docs/COMPLETION_REPORT.md)
- [Đặc tả và quyết định đến trễ](docs/SPECIFICATION.md)
- [Quy ước cho agent](AGENTS.md), [kế hoạch](docs/PLAN.md)

## Chạy trên MySQL của bạn

1. Cài Java 17, MySQL 8, Node.js 18+ (máy kiểm tra dùng Node 22). Đặt `JAVA_HOME` trỏ JDK 17. Không chạy Gradle 8.10 bằng JDK 25.
2. Trong `clinicq-booking`, sao chép `.env.example` thành `.env`, điền kết nối MySQL của bạn. Giữ `CLINICQ_TODAY=2026-12-23`. `.env` đã bị loại khỏi Git.
3. Dừng backend, nạp `database/init.sql` vào MySQL. **Tệp này xoá toàn bộ database clinicq_db**, chỉ chạy trên CSDL dành cho bài tập. Không sửa seed. Khi backend khởi động, Hibernate tạo thêm `reschedule_logs` và FK.

PowerShell, từ `clinicq-booking` (thay đường dẫn mysql nếu chưa có PATH):

```powershell
Get-Content -Raw -Encoding UTF8 database/init.sql | mysql --default-character-set=utf8mb4 -u root -p
cd backend
$env:JAVA_HOME='C:/Program Files/Java/jdk-17'
.\gradlew.bat bootRun
```

Terminal khác, từ `clinicq-booking/frontend`:

```powershell
npm ci
npm run dev
```

Mở http://localhost:5173 hoặc http://127.0.0.1:5173. API: http://localhost:8080/api/health. macOS dùng `./gradlew bootRun` và `chmod +x gradlew` nếu cần.

## Kiểm tra

```powershell
# Trong backend
.\gradlew.bat test bootJar
# Trong frontend
npm run build
```

Bộ tích hợp `tests/api_integration.py` gọi HTTP thật và đặt lại dữ liệu trên MySQL thử nghiệm cổng **3307**. Chỉ dùng với backend trỏ vào MySQL thử nghiệm này; bộ kiểm tra từ chối cổng 3306. Cần nạp seed gốc trước và chạy backend để tạo bảng lịch sử. `MYSQL_BIN` chỉ đường dẫn mysql, `MYSQL_TEST_PORT` chọn cổng thử, `API_BASE` chọn backend. Không chạy với CSDL đang dùng thực tế.

Từ gốc repository:

```powershell
python tests/api_integration.py
# Cài công cụ kiểm UI, không thay manifest/lockfile:
cd clinicq-booking/frontend
npm install --no-save --package-lock=false playwright
cd ../..
node tests/browser.mjs
```

Kiểm UI dùng Chrome cài sẵn, tự tạo ảnh desktop/mobile/lịch sử trong `docs/evidence`. Chạy API test trước mỗi lần kiểm UI để khôi phục dữ liệu; UI test tạo thêm một bệnh nhân thử và đổi #5. Cả hai script dùng dữ liệu seed để kiểm, mã nghiệp vụ không viết cứng các ID đó.

Trong phiên triển khai đã dùng MySQL 8.0.45 riêng tại `../tmp/mysql-data`, cổng 3307, chỉ bind 127.0.0.1; không thay đổi MySQL 3306 đang có. Backend được chạy với biến môi trường của tiến trình để kết nối CSDL thử, không cần lấy mật khẩu MySQL cá nhân. Dữ liệu và tiến trình thử không thuộc repository; nếu đóng hoặc khởi động lại máy, làm theo phần chạy ở trên hoặc dựng lại MySQL thử trước khi kiểm tra.

## API

| Phương thức | Đường dẫn | Đầu vào / kết quả |
|---|---|---|
| GET | `/api/health` | Ngày nghiệp vụ |
| GET | `/api/doctors` | Danh sách bác sĩ |
| GET | `/api/appointments` | Bộ lọc `status`, `patient`, `specialty` |
| POST | `/api/appointments` | `doctorId,patientName,appointmentDate,startTime` |
| GET | `/api/appointments/{id}` | `appointment,history` |
| POST | `/api/appointments/{id}/check-in` | `arrivalTime` |
| POST | `/api/appointments/{id}/reschedule` | `newDate,newStartTime`; trả `appointment,fee,history` |
| POST | `/api/appointments/{id}/complete` | `serviceFee?,discountCode?` |
| GET | `/api/reports/doctors` | `from,to`; trả mọi bác sĩ tăng dần ID |

Đến trễ quá 15 phút: 409, vẫn BOOKED, không thu phí, lễ tân thực hiện đổi lịch. Dữ liệu mẫu có số lần đổi cũ nhưng không có chi tiết; ứng dụng chỉ hiển thị lịch sử được lưu thật.

Repository dự kiến mang tên `HN-KS24-CNTT2_AIDD_Hackathon01`. Chưa cấu hình GitHub remote và chưa nộp liên kết lên hệ thống thi. Gốc Git là thư mục `starter-kit`, bao gồm `submission.md` và `sample-agent.diff`.
