# Nhập Workbook

## Lệnh
`npm run import:workbook -- --file ./NganHang_HSG_Toan9_so_hoa_dot1.xlsx --dry-run`

Sau khi kiểm tra báo cáo, chạy `--commit` để ghi dữ liệu. Mặc định là dry-run.

## Quy tắc
- Đọc đúng 8 sheet: DeThi, BaiToan, BoDe, PhuongPhap, ChuyenDe, Nguon, NhatKy, DanhMuc.
- Giữ nguyên mã nghiệp vụ; không tự sinh mã thay thế.
- Kiểm tra tiêu đề, mã trùng, khóa ngoại và số dòng trước khi ghi.
- Ghi import_jobs/import_records; upsert theo business_code.
- Không tự chuyển trạng thái nội dung sang VERIFIED/PUBLISHED.
- Nên chạy trên database staging hoặc bản sao trước lần nhập đầu tiên.
