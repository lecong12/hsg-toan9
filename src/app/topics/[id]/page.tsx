import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { getTopicRows } from "@/lib/public-data-cache";
import MathText from "@/components/math-text";

type Topic = {
  id: string; business_code: string; name: string; domain: string | null;
  scope: string | null; foundation: string | null; problem_types: string | null;
  learning_content: string | null; publication_status: string;
};
type Question = {
  id: string; business_code: string; normalized_statement: string | null;
  original_statement: string | null; problem_type: string | null;
  difficulty: string | null; verification_status: string;
  publication_status: string;
};

export default async function TopicDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = (await getTopicRows()) as Topic[];
  const topic = rows.find((item) => item.id === id);
  if (!topic) notFound();

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  );
  const { data, error } = topic.domain
    ? await supabase.from("questions")
        .select("id,business_code,normalized_statement,original_statement,problem_type,difficulty,verification_status,publication_status")
        .eq("topic", topic.domain)
        .eq("verification_status", "ĐÃ GIẢI VÀ KIỂM TRA ĐỘC LẬP")
        .order("business_code", { ascending: true })
        .limit(30)
    : { data: [], error: null };
  const questions = (data ?? []) as Question[];

  return <main>
    <p className="back-link"><Link href="/topics">← Quay lại danh mục chuyên đề</Link></p>
    <header className="page-intro topic-detail-intro">
      <p className="eyebrow">{topic.domain ?? "CHUYÊN ĐỀ"} · {topic.business_code}</p>
      <h1>{topic.name}</h1>
      <p>{topic.scope || "Chuyên đề kiến thức và luyện tập Toán 9."}</p>
      <div className="topic-detail-actions">
        <Link className="primary-button" href={`/search?topic=${encodeURIComponent(topic.domain ?? "")}`}>Tìm bài tập thuộc mạch này →</Link>
      </div>
    </header>

    <div className="topic-detail-layout">
      <section className="topic-detail-main">
        <article className="topic-detail-panel">
          <p className="section-kicker">01 · PHẠM VI KIẾN THỨC</p>
          <h2>Em cần nắm những gì?</h2>
          <p><MathText content={topic.scope || "Nội dung đang được cập nhật."}/></p>
        </article>
        <article className="topic-detail-panel">
          <p className="section-kicker">02 · KIẾN THỨC NỀN</p>
          <h2>Nền tảng cần ôn tập</h2>
          <p><MathText content={topic.foundation || "Chưa có dữ liệu kiến thức nền."}/></p>
        </article>
        <article className="topic-detail-panel">
          <p className="section-kicker">03 · CÁC DẠNG TOÁN</p>
          <h2>Những dạng bài cần luyện</h2>
          <p><MathText content={topic.problem_types || "Các dạng toán sẽ được bổ sung."}/></p>
        </article>
        <article className="topic-detail-panel">
          <p className="section-kicker">04 · LỘ TRÌNH HỌC TẬP</p>
          <h2>Học theo trình tự</h2>
          <ol>
            <li>Ôn lại kiến thức nền và ghi nhớ điều kiện áp dụng của từng định lý, công thức.</li>
            <li>Học từng dạng toán; tự trình bày lời giải trước khi xem gợi ý.</li>
            <li>Luyện bài từ cơ bản đến nâng cao, sau mỗi bài hãy tự kiểm tra lập luận và điều kiện.</li>
            <li>Ghi lại lỗi sai và quay lại đúng phần kiến thức còn yếu.</li>
          </ol>
          {topic.learning_content && <p className="topic-learning-note"><MathText content={topic.learning_content}/></p>}
        </article>
      </section>

      <aside className="topic-detail-aside">
        <div className="topic-detail-panel topic-study-box">
          <p className="section-kicker">BẮT ĐẦU LUYỆN TẬP</p>
          <h2>Học đi đôi với làm</h2>
          <p>Chọn bài trong Kho đề để vận dụng kiến thức của chuyên đề.</p>
          <Link className="primary-button" href={`/search?topic=${encodeURIComponent(topic.domain ?? "")}`}>Mở danh sách bài tập →</Link>
        </div>
        <div className="topic-detail-panel">
          <p className="section-kicker">BÀI TẬP ĐÃ KIỂM CHỨNG</p>
          <h2>{questions.length} bài đã giải và kiểm tra độc lập</h2>
          {error ? <p>Hiện chưa tải được danh sách bài tập. Em có thể mở Kho đề để tìm kiếm.</p> :
            questions.length ? <div className="topic-verified-list">{questions.map((question) => <article key={question.id}>
              <div className="topic-verified-meta"><strong>{question.business_code}</strong><span>{question.difficulty || "Bài tập"}</span></div>
              <p><MathText content={question.normalized_statement || question.original_statement || "Chưa có nội dung đề."}/></p>
              <Link href={`/solve/${question.id}`}>Mở bài và luyện giải →</Link>
              {question.publication_status !== "PUBLISHED" && <small>Bản ghi tham khảo trong Kho đề; chưa phải đề công bố.</small>}
            </article>)}</div> :
            <p>Chưa có bài tập nào thuộc chuyên đề này được xác nhận ở trạng thái “Đã giải và kiểm tra độc lập”. Không hiển thị bài chưa kiểm chứng ở mục này.</p>}
        </div>
      </aside>
    </div>
    <p className="back-link"><Link href="/topics">← Danh mục chuyên đề</Link></p>
  </main>;
}
