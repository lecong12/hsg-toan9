import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const supabase = await createSupabaseServerClient();
  let results: { id:string; business_code:string; normalized_statement:string|null; topic:string|null; difficulty:string|null }[] = [];
  if (q.trim()) {
    const { data } = await supabase.from("questions").select("id,business_code,normalized_statement,topic,difficulty")
      .eq("publication_status","PUBLISHED").or(`business_code.ilike.%${q}%,normalized_statement.ilike.%${q}%`).limit(50);
    results = data ?? [];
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
      <p className="result-summary">Tìm thấy <strong>{results.length}</strong> kết quả phù hợp với “{q}”{results.length === 50 ? " (hiển thị tối đa 50 kết quả)" : ""}.</p>
      <div className="results-list">
        {results.map(x=><article className="result-card" key={x.id}>
          <span className="result-code">{x.business_code}</span>
          <p>{x.normalized_statement || "Chưa có nội dung chuẩn hóa."}</p>
          <div className="result-meta"><span>{x.topic ?? "Chưa phân loại chủ đề"}</span><span>{x.difficulty ?? "Chưa đánh giá độ khó"}</span></div>
        </article>)}
        {results.length === 0 && <div className="empty-state"><strong>Chưa có kết quả được công bố</strong>Thử thay đổi từ khóa hoặc kiểm tra lại mã bài. Những bản ghi chưa được duyệt sẽ chưa xuất hiện trong kết quả công khai.</div>}
      </div>
    </> : <div className="empty-state"><strong>Bắt đầu từ một từ khóa</strong>Nhập mã bài, tên dạng toán hoặc một cụm từ trong đề bài để tra cứu.</div>}
  </main>;
}
