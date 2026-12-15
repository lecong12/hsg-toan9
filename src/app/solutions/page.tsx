import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import MathText from "@/components/math-text";

type Solution = {
  content: string;
  origin: string;
  verification_status: string | null;
  source_description: string | null;
  is_preferred: boolean;
};
type Question = {
  id: string;
  business_code: string;
  original_statement: string | null;
  normalized_statement: string | null;
  topic: string | null;
  problem_type: string | null;
  workbook_method: string | null;
  school_year: string | null;
  province: string | null;
  solutions: Solution[];
};

export default async function SolutionsPage({ searchParams }: {
  searchParams: Promise<{ q?: string; page?: string; verified?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const verified = params.verified === "yes";
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const pageSize = 20;
  const supabase = await createSupabaseServerClient();

  let query = supabase.from("questions")
    .select("id,business_code,original_statement,normalized_statement,topic,problem_type,workbook_method,school_year,province,solutions!inner(content,origin,verification_status,source_description,is_preferred)", { count: "exact" })
    .order("business_code", { ascending: true });
  if (q) query = query.ilike("search_text", `%${q}%`);
  if (verified) query = query.eq("solutions.verification_status", "VERIFIED");

  const { data, error, count } = await query
    .range((requestedPage - 1) * pageSize, requestedPage * pageSize - 1);
  const questions = (data ?? []) as unknown as Question[];
  const total = count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const pageUrl = (next: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (verified) search.set("verified", "yes");
    search.set("page", String(next));
    return "/solutions?" + search.toString();
  };

  return <main>
    <div className="page-intro">
      <p className="eyebrow">Kho đề · Học từ lời giải</p>
      <h1>Thư viện lời giải</h1>
      <p>Tham khảo lời giải đã được lưu trong ngân hàng, đối chiếu cách lập luận và phương pháp giải. Trạng thái kiểm chứng được hiển thị riêng cho từng lời giải.</p>
    </div>
    <section className="search-panel">
      <form className="question-filter" action="/solutions">
        <label className="filter-field filter-keywords">
          <span>Tìm theo mã bài, nội dung hoặc chủ đề</span>
          <input className="search-input" name="q" defaultValue={q} placeholder="Nhập từ khóa tìm lời giải..." />
        </label>
        <label className="filter-field">
          <span>Trạng thái lời giải</span>
          <select className="search-input" name="verified" defaultValue={verified ? "yes" : ""}>
            <option value="">Tất cả lời giải</option>
            <option value="yes">Đã kiểm chứng</option>
          </select>
        </label>
        <div className="filter-actions">
          <button className="search-submit" type="submit">Tìm lời giải</button>
          <Link className="filter-reset" href="/solutions">Xóa bộ lọc</Link>
        </div>
      </form>
    </section>
    <p className="result-summary">Tìm thấy <strong>{total}</strong> bài toán có lời giải phù hợp · Trang {page}/{pageCount}.</p>
    {error ? <div className="empty-state"><strong>Chưa tải được thư viện lời giải</strong>Vui lòng thử lại sau ít phút.</div> :
      questions.length ? <div className="result-list">{questions.map((question) => {
        const solutions = [...(question.solutions ?? [])].sort((a, b) =>
          Number(b.is_preferred) - Number(a.is_preferred));
        return <article className="result-card" key={question.id}>
          <div className="result-card-top">
            <span className="result-code">{question.business_code}</span>
            <span className="status-published">{solutions.length} lời giải</span>
          </div>
          <div className="question-rendered"><MathText content={question.normalized_statement || question.original_statement || "Chưa có nội dung đề bài."} /></div>
          <div className="result-primary-meta">
            {[question.topic, question.problem_type, question.workbook_method, question.province, question.school_year].filter(Boolean).map((item, index) => <span key={index}>{item}</span>)}
          </div>
          <div className="solution-list">
            {solutions.map((solution, index) => <section className="solution-item" key={index}>
              <p className="solution-meta">
                <strong>{solution.is_preferred ? "Lời giải ưu tiên" : solution.origin || "Lời giải tham khảo"}</strong>
                {solution.verification_status && <> · {solution.verification_status === "VERIFIED" ? "Đã kiểm chứng" : solution.verification_status}</>}
                {!solution.verification_status && " · Chưa có trạng thái kiểm chứng"}
              </p>
              <div className="solution-content"><MathText content={(solution.content || "").replace(/\\n/g, "\n")} /></div>
              {solution.source_description && <p className="muted">Nguồn: {solution.source_description}</p>}
            </section>)}
          </div>
          <div className="result-card-footer"><Link className="solve-card-link" href={"/solve/" + question.id}>Tự giải lại bài này →</Link></div>
        </article>;
      })}</div> : <div className="empty-state"><strong>Chưa tìm thấy lời giải phù hợp</strong>Thử từ khóa khác hoặc bỏ bộ lọc kiểm chứng.</div>}
    {!error && pageCount > 1 && <nav className="pagination" aria-label="Phân trang">
      {page > 1 && <Link href={pageUrl(page - 1)}>← Trước</Link>}
      <span>Trang {page} / {pageCount}</span>
      {page < pageCount && <Link href={pageUrl(page + 1)}>Tiếp →</Link>}
    </nav>}
  </main>;
}
