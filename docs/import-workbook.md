# Nhập Workbook Ngân hàng HSG Toán 9

## Tệp nguồn
`NganHang_HSG_Toan9_so_hoa_dot1.xlsx`

Workbook v3.8 có 12 sheet. Importer nhập 10 sheet: `DeThi`, `BaiToan`, `BoDe`, `PhuongPhap`, `ChuyenDe`, `Nguon`, `NhatKy`, `DanhMuc`, `TaiLieuSoHoa` và `TaiLieuThamKhao`. `TongQuan_v3_8` và `HuongDan` là sheet tổng quan/hướng dẫn, không nhập vào CSDL. Importer đọc tiêu đề thực tế và giữ nguyên toàn bộ hàng nguồn trong cột `raw_data` để không mất trường chưa được chuẩn hóa.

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
- `TaiLieuSoHoa`: nhóm các trang theo `MaTaiLieu`, lưu nguyên văn từng trang trong `documents.raw_data.pages`; không tách 534 trang thành 534 document.
- `TaiLieuThamKhao`: gắn metadata tham khảo vào document OCR tương ứng theo tên tệp, không nhân đôi nội dung trang đã số hóa.
- Metadata đề thi: ưu tiên `PDF_URL` tường minh; lưu `TrangThaiPDF` và `GhiChuPDF` cùng hàng nguồn trong `raw_data`, không tự coi URL chưa xác minh là PDF đã kiểm chứng; không tải PDF nhị phân.
- Mỗi bản ghi giữ nguyên hàng gốc trong raw_data; import_jobs/import_records ghi nhật ký lần nhập.

## Quy tắc an toàn
- Mọi nội dung mới mặc định DRAFT; không tự công bố VERIFIED/PUBLISHED.
- Không xóa dữ liệu cũ; upsert theo mã nghiệp vụ, có thể chạy lại.
- Không suy đoán hoặc tự sửa nội dung Workbook.
- Chạy dry-run và đối soát số lượng trước khi commit.


## Công thức toán học và hiển thị trên website

- Giữ nguyên văn bản đề gốc trong `DeBaiNguyenGoc`; không thay thế nội dung nguồn bằng LaTeX.
- Trong `DeBaiChuanHoa`, giữ nguyên câu chữ tiếng Việt và đánh dấu rõ các đoạn công thức bằng delimiter:
  - Công thức trong dòng: `\\( ... \\)`
  - Công thức độc lập/nhiều dòng: `\\[ ... \\]`
- Ví dụ phần dẫn chung: `Cho biểu thức \\(A=\\left(\\frac{\\sqrt{x}+2}{x+2\\sqrt{x}+1}-\\frac{\\sqrt{x}-2}{x-1}\\right)\\cdot\\frac{(x-1)^2}{2}\\), với \\(x\\geq0, x\\ne1\\).`
- Ví dụ hệ phương trình: `\\[\\begin{cases}x^2-3y=2\\\\9y^2-8x=8\\end{cases}\\]`
- Ý a), b), c), d) phải nằm trong cùng một dòng câu lớn; phần dẫn chung phải đứng trước các ý và không bị nhập vào ý a).
- Không dùng dấu chấm phẩy để thay cho ngoặc hệ phương trình; không chuyển mọi dấu `/` thành phân số bằng quy tắc tự động.
- Chỉ đưa công thức vào delimiter sau khi đã đối chiếu PDF/ảnh gốc. Nếu phạm vi tử/mẫu, căn thức, số mũ hoặc ký hiệu chưa rõ, đánh dấu cần xác minh.
- Website dùng component `MathText` và KaTeX để render delimiter inline/block. Không dùng HTML/LaTeX thô chưa được kiểm soát.
- Importer tiếp tục lưu nguyên hàng Workbook trong `raw_data`; không tự chuyển đổi hoặc viết lại câu chữ khi nhập.
