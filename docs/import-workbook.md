# Nhập Workbook Ngân hàng HSG Toán 9

## Tệp nguồn
`NganHang_HSG_Toan9_so_hoa_dot1.xlsx`

Workbook có đúng 8 sheet. Importer đọc tiêu đề thực tế và giữ nguyên toàn bộ hàng nguồn trong cột `raw_data` để không mất trường chưa được chuẩn hóa.

## Kiểm tra trước khi nhập
```bash
npm install
npm run import:workbook -- --file ./NganHang_HSG_Toan9_so_hoa_dot1.xlsx
```
Mặc định là DRY_RUN. Importer kiểm tra sheet, khóa nghiệp vụ duy nhất (trừ NhatKy vì MaLog được lặp hợp lệ), và các khóa liên kết DeThi/BaiToan/BoDe/PhuongPhap/ChuyenDe.

## Nhập dữ liệu
Thiết lập biến môi trường ở máy chạy importer; không đưa service-role key vào mã nguồn, GitHub commit hoặc trình duyệt:
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Sau khi dry-run không có lỗi:
```bash
npm run import:workbook -- --file ./NganHang_HSG_Toan9_so_hoa_dot1.xlsx --commit
```

## Nội dung được nhập
- Nguon, DeThi, BaiToan, BoDe, PhuongPhap, ChuyenDe.
- Lời giải gốc từ cột LoiGiai vào solutions với origin=WORKBOOK.
- Quan hệ UUID: đề–bài, bài–chuyên đề, bài–phương pháp, bộ đề–bài, phương pháp–chuyên đề.
- NhatKy và DanhMuc.
- Metadata tài liệu đề thi từ các trường TenTepGoc/NguonURL; không tải PDF nhị phân nếu Workbook chỉ lưu URL.
- Mỗi bản ghi giữ nguyên hàng gốc trong raw_data; import_jobs/import_records ghi nhật ký lần nhập.

## Quy tắc an toàn
- Mọi nội dung mới mặc định DRAFT; không tự công bố VERIFIED/PUBLISHED.
- Không xóa dữ liệu cũ; upsert theo mã nghiệp vụ, có thể chạy lại.
- Không suy đoán hoặc tự sửa nội dung Workbook.
- Chạy dry-run và đối soát số lượng trước khi commit.
