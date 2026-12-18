# Kế hoạch triển khai và kiểm chứng

1. Giữ starter-kit nguyên bản trong commit đầu. Đọc trọn đề, ghi quy ước và đặc tả, quyết định ca đến trễ. Kiểm: git show commit đầu; kiểm hash sample-agent.diff/init.sql không đổi.
2. Backend 4.1: tìm tên, chuyên khoa, check-in và lỗi chuẩn. Kiểm: nguyen/NGUYEN/dấu cách; bộ lọc AND; giờ sai/24:00; sớm/đúng/trễ 15/trễ 16; ngày khác/trạng thái khác/404.
3. Backend 4.2 và MySQL: DTO, lịch sử có FK, transaction và khoá bác sĩ; tính phí làm tròn. Kiểm: >=3/đúng3/1/2/0 ngày; lần2/lần3; slot CANCELLED/giữ chỗ/khác bác sĩ; ngày +14/+15; ngày thật, slot ranh giới; rollback, reload và restart vẫn có lịch sử.
4. Backend 4.3: hoàn tất, giảm giá, báo cáo. Kiểm: không mã, 33.500 làm tròn, trần, phí đổi không được giảm, dữ liệu sai, trạng thái/404, report hai đầu/đủ bác sĩ/0/không dùng completed_date.
5. React: biểu mẫu đầy đủ, trạng thái đang tải/lỗi/thành công, lịch sử và báo cáo; bảo toàn đặt lịch/bộ lọc. Kiểm trên trình duyệt desktop/mobile, reload, lỗi Console, `npm run build`.
6. Kiểm thử tích hợp HTTP thật với MySQL 8 trên CSDL riêng để không xoá dữ liệu máy. Nạp nguyên seed vào schema thử bằng cách chỉ thay tên CSDL trong bộ nhớ; lưu kết quả thực, chứng minh lịch sử tồn tại sau restart. Chạy test tự động với dữ liệu khác mẫu.
7. Phản biện đúng ba lỗi trong sample-agent.diff; cập nhật submission.md, README, báo cáo yêu cầu. Commit theo tiến độ; kiểm git diff --stat, status sạch, không có bí mật/build trong git. Ghi rõ việc GitHub/thông tin cá nhân chưa có thay vì bịa.

Thứ tự thực hiện: preparation -> backend -> frontend -> validation/handover. Các kết quả chỉ đánh dấu đạt sau khi chạy kiểm tra.
