import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import MathText from "@/components/math-text";

type Topic = {
  id: string; business_code: string; name: string; domain: string | null;
  scope: string | null; foundation: string | null; problem_types: string | null;
  learning_content: string | null; status: string | null; version: string | null;
  publication_status: string; raw_data: Record<string, unknown> | null;
};
function getPdfUrl(raw: Record<string, unknown> | null): string | null {
  if (!raw) return null;
  for (const key of ["PDF_URL", "PdfUrl", "pdf_url", "LinkPDF", "LienKetPDF", "URL_PDF", "file_url"]) {
    const value = raw[key];
    if (typeof value === "string" && /^https?:\/\//i.test(value.trim())) return value.trim();
  }
  return null;
}
export default async function TopicsPage() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("topics")
    .select("id,business_code,name,domain,scope,foundation,problem_types,learning_content,status,version,publication_status,raw_data")
    .order("domain", { ascending: true }).order("business_code", { ascending: true });
  const topics = (data ?? []) as Topic[];
  const groupedTopics = new Map<string, Topic[]>();
  for (const topic of topics) {
    const group = topic.domain || "Khác";
    const current = groupedTopics.get(group);
    if (current) current.push(topic);
    else groupedTopics.set(group, [topic]);
  }
  const groups = [...groupedTopics.keys()];
  return <main>
    <div className="page-intro"><p className="eyebrow">Ngân hàng tri thức · Hệ thống chuyên đề</p>
      <h1>Chuyên đề Toán học lớp 9</h1>
      <p>Tra cứu nội dung, phạm vi kiến thức, nền tảng và các dạng toán theo từng chuyên đề.</p></div>
    {error ? <div className="empty-state"><strong>Chưa tải được dữ liệu chuyên đề</strong>Vui lòng tải lại trang hoặc kiểm tra quyền đọc dữ liệu.</div> :
      topics.length ? <div className="topic-groups">{groups.map((group) => <section className="topic-group" key={group}>
        <div className="topic-group-heading"><span>{group}</span><span>{groupedTopics.get(group)?.length ?? 0} chuyên đề</span></div>
        <div className="topic-grid">{(groupedTopics.get(group) ?? []).map((topic) => {
          const pdfUrl = getPdfUrl(topic.raw_data);
          return <article className="topic-card" key={topic.id}>
            <div className="topic-card-top"><span className="result-code">{topic.business_code}</span><span className="topic-status">{topic.publication_status === "PUBLISHED" ? "Đã công bố" : "Tài liệu tham khảo"}</span></div>
            <h2>{topic.name}</h2>
            {topic.scope && <p><strong>Phạm vi:</strong> <MathText content={topic.scope} /></p>}
            {topic.foundation && <p><strong>Kiến thức nền:</strong> <MathText content={topic.foundation} /></p>}
            {topic.problem_types && <p><strong>Các dạng toán:</strong> <MathText content={topic.problem_types} /></p>}
            {topic.learning_content && <p><strong>Nội dung học tập:</strong> <MathText content={topic.learning_content} /></p>}
            <div className="topic-actions">{pdfUrl ? <a className="exam-document-link" href={pdfUrl} target="_blank" rel="noopener noreferrer">▤ Mở PDF ở tab mới ↗</a> : <span className="topic-no-pdf">Chưa có đường dẫn PDF được lưu trong dữ liệu chuyên đề.</span>}</div>
          </article>;
        })}</div>
      </section>)}</div> : <div className="empty-state"><strong>Chưa có chuyên đề</strong>Dữ liệu chuyên đề chưa được nhập vào ngân hàng.</div>}
    <p className="back-link"><Link href="/">← Trở về trang chủ</Link></p>
  </main>;
}
