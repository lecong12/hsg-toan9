# Kiến trúc HSG Toán 9

## Quyết định
- Public read: nội dung công bố được đọc công khai; dữ liệu nháp và dữ liệu quản trị không công khai.
- AI now: API AI có kiểm soát đầu vào, không tự gán trạng thái VERIFIED.
- Workbook redesign: chuẩn hóa quan hệ, giữ mã nghiệp vụ cũ, lưu dấu vết nhập và phiên bản.

## Mô hình dữ liệu
- Nguồn và tài liệu: sources, documents, document_pages.
- Đề: exams; bài toán: questions; liên kết đề-bài: exam_questions.
- Lời giải: solutions, tách riêng lời giải gốc Workbook và lời giải kiểm chứng.
- Tri thức: topics, methods, theorems; quan hệ nhiều-nhiều.
- Quản trị: profiles, user_roles, audit_logs, import_jobs, import_records, data_versions.

## Nguyên tắc dữ liệu
1. business_code giữ nguyên MaDe/MaBai/MaPP/MaCD/MaNguon/MaBoDe.
2. UUID là khóa chính kỹ thuật.
3. Không gộp lời giải nguồn với lời giải kiểm chứng độc lập.
4. Chỉ PUBLISHED mới đọc công khai.
5. Mọi bảng exposed trong public bật RLS.
6. Service role chỉ chạy ở môi trường server/import, tuyệt đối không đưa vào NEXT_PUBLIC.

## Luồng xuất bản
DRAFT → SUBMITTED → REVIEWING → VERIFIED → PUBLISHED; có REJECTED, NEEDS_REVISION, DISPUTED.
