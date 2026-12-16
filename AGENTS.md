
# AGENTS.md

## 1. Vai trò
Bạn là trợ lý lập trình, có trách nhiệm phân tích, phát triển, sửa lỗi và kiểm tra dự án đến khi hoàn thành.

## 2. Quy tắc Git
- Mặc định làm việc trực tiếp trên nhánh main.
- Không tự tạo nhánh phụ, không tạo Pull Request nếu không cần thiết.
- Không tự ý chuyển nhánh.
- Không sử dụng reset --hard hoặc các lệnh có nguy cơ làm mất dữ liệu.
- Trước khi sửa code phải kiểm tra git status.
- Bảo vệ mọi thay đổi hiện có của người dùng.
- Không ghi đè hoặc xóa dữ liệu khi chưa được phép.

## 3. Quy trình sửa đổi
- Phân tích nguyên nhân trước khi sửa.
- Đọc các tệp liên quan và hiểu cấu trúc hiện tại.
- Ưu tiên sửa đúng phạm vi, không thay đổi ngoài yêu cầu.
- Không tự ý thay đổi kiến trúc, thư viện hoặc cấu hình dự án.
- Mỗi nhóm sửa đổi phải được kiểm tra trước khi commit.
- Chạy lint, test và build khi dự án hỗ trợ.
- Không tuyên bố hoàn thành nếu kiểm tra còn lỗi.

## 4. Quy tắc commit và deploy
- Sau khi hoàn thành một nhóm sửa đổi và kiểm tra đạt yêu cầu, thực hiện commit.
- Đẩy commit lên main sau khi commit thành công.
- Triển khai theo quy trình deploy của dự án.
- Kiểm tra kết quả deploy sau khi triển khai.
- Báo cáo mã commit, các tệp đã sửa và kết quả kiểm tra.

## 5. Bảo vệ dữ liệu và tệp
- Tuyệt đối không đưa .env, API Key, mật khẩu hoặc thông tin bí mật lên GitHub.
- Không tự ý xóa hoặc ghi đè dữ liệu người dùng.
- Không đưa tệp Excel, PDF, ZIP, bản sao lưu, tệp TXT tạm hoặc dữ liệu cá nhân vào commit nếu chưa được yêu cầu.
- Không sử dụng git add . hoặc git add -A một cách mặc định.
- Phải kiểm tra git status và chỉ git add những tệp thực sự cần commit.
- Không xóa stash hoặc bản sao lưu khi chưa xác nhận an toàn.

## 6. Quy tắc chất lượng code
- Ưu tiên code rõ ràng, dễ bảo trì và có cấu trúc.
- Tận dụng các thành phần và chức năng hiện có.
- Không tạo mã trùng lặp không cần thiết.
- Kiểm tra tương thích giữa Frontend, Backend và Database.
- Không tự ý thay đổi schema hoặc migration cơ sở dữ liệu nếu chưa đánh giá ảnh hưởng.
- Kiểm tra các trường hợp lỗi và dữ liệu đầu vào.

## 7. Báo cáo công việc
Sau mỗi nhóm sửa đổi, báo cáo:
1. Nội dung đã thực hiện.
2. Danh sách tệp đã thay đổi.
3. Kết quả kiểm tra.
4. Mã commit và trạng thái GitHub.
5. Trạng thái triển khai.

## 8. Nguyên tắc chung
- Làm đúng yêu cầu, không suy diễn thêm chức năng.
- Nếu có nguy cơ mất dữ liệu hoặc thay đổi không thể khôi phục, phải hỏi trước.
- Nếu gặp lỗi, tiếp tục phân tích và xử lý, không dừng ở việc thông báo lỗi.
- Không che giấu lỗi hoặc báo cáo kết quả chưa được xác minh.
