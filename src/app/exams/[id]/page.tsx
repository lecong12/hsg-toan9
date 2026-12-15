import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import MathText from "@/components/math-text";

type ExamDocument = {
  id: string;
  business_code: string;
  title: string;
  school_year: string | null;
  province: string | null;
  document: { file_url: string | null; original_filename: string | null; verification_status: string | null } | { file_url: string | null; original_filename: string | null; verification_status: string | null }[] | null;
  source: { url: string | null } | { url: string | null }[] | null;
};

export default async function ExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("exams")
    .select("id,business_code,title,school_year,province,document:documents(file_url,original_filename,verification_status),source:sources(url)")
    .eq("id", id).maybeSingle();
  if (error || !data) notFound();
  const exam = data as unknown as ExamDocument;
  const document = Array.isArray(exam.document) ? exam.document[0] : exam.document;
  const sources = Array.isArray(exam.source) ? exam.source : exam.source ? [exam.source] : [];
  const url = document?.file_url || sources.find(item => item.url)?.url || null;
  const isPdf = !!url && url.toLowerCase().split("?")[0].endsWith(".pdf");
  return <main>
    <div className="page-intro">
      <p className="eyebrow">Ngân hàng tri thức · Nội dung đề thi</p>
      <h1><MathText content={exam.title} /></h1>
      <p>{exam.business_code} {exam.province ? ` · ${exam.province}` : ""} {exam.school_year ? ` · Năm học ${exam.school_year}` : ""}</p>
    </div>
    <div className="document-toolbar">
      <Link className="back-link" href="/exams">← Quay lại danh sách đề thi</Link>
      {url && <a className="exam-document-link" href={url} target="_blank" rel="noopener noreferrer">{isPdf ? "Mở PDF gốc ở tab mới ↗" : "Mở trang nguồn ↗"}</a>}
    </div>
    {url && isPdf ? <section className="document-viewer">
      <div className="document-viewer-heading">{isPdf ? "Bản PDF đề thi" : "Trang nội dung đề thi từ nguồn"}</div>
      <iframe title={exam.title} src={isPdf ? url : url} className="document-frame" loading="lazy" referrerPolicy="no-referrer"/>
      <p className="document-fallback">Nếu tài liệu không hiển thị trong khung (do website nguồn chặn nhúng), hãy chọn <a href={url} target="_blank" rel="noopener noreferrer">Mở nguồn gốc</a> để xem trực tiếp.</p>
    </section> : url ? <div className="empty-state"><strong>Nguồn hiện là trang giới thiệu, chưa phải tệp PDF trực tiếp</strong>Chọn “Mở trang nguồn” để truy cập tài liệu gốc tại website lưu trữ.</div> : <div className="empty-state"><strong>Chưa có đường dẫn tài liệu</strong>Đề thi này hiện chưa có tệp hoặc trang nguồn được lưu.</div>}
    {document?.verification_status && <p className="exam-verification">Tình trạng tài liệu: {document.verification_status}</p>}
  </main>;
}
