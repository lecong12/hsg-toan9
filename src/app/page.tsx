import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createSupabaseServerClient();
  const [{ count: questions }, { count: exams }, { count: topics }] = await Promise.all([
    supabase.from("questions").select("*", { count: "exact", head: true }),
    supabase.from("exams").select("*", { count: "exact", head: true }),
    supabase.from("topics").select("*", { count: "exact", head: true })
  ]);

  return <main>
    <section className="hero">
      <div className="hero-content">
        <p className="eyebrow">Không gian tri thức · Bồi dưỡng học sinh giỏi</p>
        <h1>Chinh phục Toán học<br/>bằng tư duy và phương pháp</h1>
        <p>Hệ thống tra cứu đề thi, bài toán, lời giải và chuyên đề dành cho học sinh giỏi Toán lớp 9. Tích lũy tri thức có hệ thống, tìm đúng dạng toán, học sâu từng phương pháp.</p>
        <div className="hero-actions">
          <Link className="button-primary" href="/search">Bắt đầu tra cứu <span aria-hidden="true">→</span></Link>
          <a className="button-light" href="#kham-pha">Khám phá hệ thống</a>
        </div>
      </div>
    </section>

    <section className="stats-grid" aria-label="Thống kê ngân hàng">
      <div className="stat-card"><span className="stat-icon" aria-hidden="true">∑</span><div><div className="stat-number">{questions ?? "—"}</div><div className="stat-label">Bài toán trong ngân hàng</div></div></div>
      <div className="stat-card"><span className="stat-icon" aria-hidden="true">▤</span><div><div className="stat-number">{exams ?? "—"}</div><div className="stat-label">Đề thi được lưu trữ</div></div></div>
      <div className="stat-card"><span className="stat-icon" aria-hidden="true">◇</span><div><div className="stat-number">{topics ?? "—"}</div><div className="stat-label">Chuyên đề kiến thức</div></div></div>
    </section>

    <section id="kham-pha">
      <div className="section-heading">
        <div><p className="section-kicker">Khám phá tri thức</p><h2>Công cụ học tập và tra cứu</h2><p className="section-desc">Tổ chức kiến thức theo nội dung, nguồn và phương pháp giải.</p></div>
      </div>
      <div className="feature-grid">
        <Link className="feature-card" href="/search"><span className="feature-icon" aria-hidden="true">⌕</span><h3>Tra cứu bài toán</h3><p>Tìm kiếm theo mã bài hoặc nội dung đề toán trong ngân hàng dữ liệu.</p><span className="feature-arrow">Mở tra cứu →</span></Link>
        <Link className="feature-card" href="/exams"><span className="feature-icon" aria-hidden="true">▤</span><h3>Đề thi tuyển chọn</h3><p>Tra cứu đề thi theo địa phương, năm học, cấp thi và đơn vị tổ chức.</p><span className="feature-arrow">Xem 64 đề thi →</span></Link>
        <Link className="feature-card" href="/topics"><span className="feature-icon" aria-hidden="true">◇</span><h3>Chuyên đề và phương pháp</h3><p>Xem hệ thống chuyên đề, phạm vi kiến thức, nền tảng và các dạng toán.</p><span className="feature-arrow">Khám phá 10 chuyên đề →</span></Link>
      </div>
    </section>

    <div className="trust-strip"><span className="trust-icon" aria-hidden="true">✓</span><span><strong>Nguyên tắc dữ liệu:</strong> Nội dung cần được kiểm chứng sẽ có trạng thái rõ ràng. Hệ thống hỗ trợ tra cứu và học tập; không tự xác nhận nguồn hoặc tính đúng đắn của lời giải.</span></div>
  </main>;
}
