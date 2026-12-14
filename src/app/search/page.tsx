import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const supabase = await createSupabaseServerClient();
  let results: { id:string; business_code:string; normalized_statement:string|null; topic:string|null; difficulty:string|null; publication_status:string; source_exam_id:string|null }[] = [];
  let searchError = false;
  if (q.trim()) {
    const { data, error } = await supabase.from("questions")
      .select("id,business_code,normalized_statement,topic,difficulty,publication_status,source_exam_id")
      .order("business_code", { ascending: true }).limit(1000);
    searchError = !!error;
    const term = q.trim().toLocaleLowerCase("vi");
    if (!error) results = (data ?? []).filter((item) =>
      [item.business_code, item.normalized_statement, item.topic, item.difficulty, item.publication_status]
        .some((value) => String(value ?? "").toLocaleLowerCase("vi").includes(term))
    ).slice(0, 100);
  }
  return <main>
    <div className="page-intro">
      <p className="eyebrow">Ngân hàng tri thức · Tra cứu</p>
      <h1>Tìm kiếm bài toán</h1>
      <p>Tìm kiếm đồng thời theo mã bài, nội dung đề, chủ đề, độ khó và trạng thái.</p>
    </div>
    <section className="search-panel">
      <form className="search-form">
        <input className="search-input" name="q" defaultValue={q} placeholder="Tìm theo mã bài, nội dung, chủ đề hoặc độ khó..." aria-label="Từ khóa tìm kiếm"/>
        <button className="search-submit" type="submit">⌕ &nbsp; Tìm kiếm</button>
      </form>
    </section>
    {searchError ? <div className="empty-state"><strong>Không thể thực hiện tìm kiếm</strong>Kiểm tra kết nối và quyền đọc dữ liệu Supabase.</div> : q.trim() ? <>
      <p className="result-summary">Tìm thấy <strong>{results.length}</strong> kết quả phù hợp với “{q}”{results.length === 100 ? " (hiển thị tối đa 100 kết quả)" : ""}.</p>
      <div className="results-list">
        {results.map(x=><article className="result-card" key={x.id}>
          <div className="result-topline">
            <span className="result-code">{x.business_code}</span>
            <span className={x.publication_status === "PUBLISHED" ? "status-published" : "status-draft"}>{x.publication_status === "PUBLISHED" ? "Đã công bố" : "Chưa kiểm chứng · Bản nhập"}</span>
          </div>
          <p>{x.normalized_statement || "Chưa có nội dung chuẩn hóa."}</p>
          <div className="result-meta"><span>{x.topic ?? "Chưa phân loại chủ đề"}</span><span>{x.difficulty ?? "Chưa đánh giá độ khó"}</span></div>\n          {x.source_exam_id && <a className="exam-document-link" href={`/exams/${x.source_exam_id}`}>▤ Xem nguyên văn đề trong PDF gốc ↗</a>}
        </article>)}
        {results.length === 0 && <div className="empty-state"><strong>Không tìm thấy bài toán phù hợp</strong>Thử thay đổi từ khóa hoặc kiểm tra lại mã bài.</div>}
      </div>
    </> : <div className="empty-state"><strong>Bắt đầu từ một từ khóa</strong>Nhập mã bài, tên dạng toán hoặc một cụm từ trong đề bài để tra cứu.</div>}
  </main>;
}
