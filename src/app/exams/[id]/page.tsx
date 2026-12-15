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
  const { data: questions } = await supabase.from("questions")
    .select("id,business_code,question_number,original_statement,normalized_statement,topic,difficulty")
    .eq("source_exam_id", id).order("question_number", { ascending: true });
  const examQuestions = questions ?? [];
  const isPdf = !!url && url.toLowerCase().split("?")[0].endsWith(".pdf");
  return <main>
    <div className="page-intro">
      <p className="eyebrow">Kho đề · Nội dung đề thi</p>
      <h1><MathText content={exam.title} /></h1>
      <p>{exam.business_code} {exam.province ? ` · ${exam.province}` : ""} {exam.school_year ? ` · Năm học ${exam.school_year}` : ""}</p>
    </div>
    <div className="document-toolbar">
      <Link className="back-link" href="/exams">← Quay lại danh sách đề thi</Link>
      {examQuestions.length > 0 && <Link className="button-primary" href={"/solve/" + examQuestions[0].id}>Bắt đầu làm bài →</Link>}
      {url && <a className="exam-document-link" href={url} target="_blank" rel="noopener noreferrer">{isPdf ? "Mở PDF gốc ở tab mới ↗" : "Mở trang nguồn ↗"}</a>}
    </div>
    {url && isPdf ? <section className="document-viewer">
      <div className="document-viewer-heading">{isPdf ? "Bản PDF đề thi" : "Trang nội dung đề thi từ nguồn"}</div>
      <iframe title={exam.title} src={isPdf ? url : url} className="document-frame" loading="lazy" referrerPolicy="no-referrer"/>
      <p className="document-fallback">Nếu tài liệu không hiển thị trong khung (do website nguồn chặn nhúng), hãy chọn <a href={url} target="_blank" rel="noopener noreferrer">Mở nguồn gốc</a> để xem trực tiếp.</p>
    </section> : url ? <div className="empty-state"><strong>Nguồn hiện là trang giới thiệu, chưa phải tệp PDF trực tiếp</strong>Chọn “Mở trang nguồn” để truy cập tài liệu gốc tại website lưu trữ.</div> : <div className="empty-state"><strong>Chưa có đường dẫn tài liệu</strong>Đề thi này hiện chưa có tệp hoặc trang nguồn được lưu.</div>}
    <section className="exam-practice-section">
      <div className="section-heading">
        <div><p className="section-kicker">Luyện tập trực tuyến</p><h2>Các câu hỏi trong đề thi</h2>
          <p className="section-desc">{examQuestions.length > 0 ? "Chọn câu hỏi để trình bày lời giải, lưu bài và nộp cho hệ thống đánh giá." : "Đề thi chưa có câu hỏi được tách và liên kết trong ngân hàng dữ liệu."}</p></div>
      </div>
      {examQuestions.length > 0 ? <div className="exam-question-list">
        {examQuestions.map((question, index) => <article className="exam-question-card" key={question.id}>
          <div className="exam-question-heading"><strong>{question.question_number ? "Câu " + question.question_number : "Câu " + (index + 1)}</strong><span className="result-code">{question.business_code}</span></div>
          <div className="question-excerpt"><MathText content={question.normalized_statement || question.original_statement || "Chưa có nội dung câu hỏi."}/></div>
          <Link className="solve-card-link" href={"/solve/" + question.id}>Làm câu này →</Link>
        </article>)}
      </div> : <div className="empty-state"><strong>Chưa thể làm trực tuyến đề thi này</strong>Hiện hệ thống mới lưu tài liệu gốc, chưa có dữ liệu câu hỏi liên kết để chấm và lưu từng câu. Bạn vẫn có thể mở PDF đề thi ở phần trên.</div>}
    </section>
    {document?.verification_status && <p className="exam-verification">Tình trạng tài liệu: {document.verification_status}</p>}
  </main>;
}
