import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const supabase = await createSupabaseServerClient();
  let results: { id:string; business_code:string; normalized_statement:string|null; topic:string|null; difficulty:string|null; publication_status:string }[] = [];
  if (q.trim()) {
    const { data, error } = await supabase.from("questions")
      .select("id,business_code,normalized_statement,topic,difficulty,publication_status")
      .or(`business_code.ilike.%${q.trim()}%,normalized_statement.ilike.%${q.trim()}%`)
      .order("business_code", { ascending: true }).limit(100);
    if (!error) results = data ?? [];
  }
  return <main>
    <div className="page-intro">
      <p className="eyebrow">Ngân hàng tri thức · Tra cứu</p>
      <h1>Tìm kiếm bài toán</h1>
      <p>Khai thác ngân hàng bài toán theo mã bài hoặc từ khóa trong nội dung đề.</p>
    </div>
    <section className="search-panel">
      <form className="search-form">
        <input className="search-input" name="q" defaultValue={q} placeholder="Nhập mã bài hoặc nội dung bài toán..." aria-label="Từ khóa tìm kiếm"/>
        <button className="search-submit" type="submit">⌕ &nbsp; Tìm kiếm</button>
      </form>
    </section>
    {q.trim() ? <>
      <p className="result-summary">Tìm thấy <strong>{results.length}</strong> kết quả phù hợp với “{q}”{results.length === 100 ? " (hiển thị tối đa 100 kết quả)" : ""}.</p>
      <div className="results-list">
        {results.map(x=><article className="result-card" key={x.id}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
            <span className="result-code">{x.business_code}</span>
            <span className={x.publication_status === "PUBLISHED" ? "status-published" : "status-draft"}>{x.publication_status === "PUBLISHED" ? "Đã công bố" : "Chưa kiểm chứng · Bản nhập"}</span>
          </div>
          <p>{x.normalized_statement || "Chưa có nội dung chuẩn hóa."}</p>
          <div className="result-meta"><span>{x.topic ?? "Chưa phân loại chủ đề"}</span><span>{x.difficulty ?? "Chưa đánh giá độ khó"}</span></div>
        </article>)}
        {results.length === 0 && <div className="empty-state"><strong>Không tìm thấy bài toán phù hợp</strong>Thử thay đổi từ khóa hoặc kiểm tra lại mã bài.</div>}
      </div>
    </> : <div className="empty-state"><strong>Bắt đầu từ một từ khóa</strong>Nhập mã bài, tên dạng toán hoặc một cụm từ trong đề bài để tra cứu.</div>}
  </main>;
}
