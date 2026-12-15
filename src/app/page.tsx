import Link from "next/link";
import { getHomeStats } from "@/lib/public-data-cache";

export default async function Home() {
  const { questions, exams, topics, methodQuestions } = await getHomeStats();

  return <main>
    <section className="hero hero-compact">
      <div className="hero-content">
        <p className="eyebrow">Không gian tri thức · Bồi dưỡng học sinh giỏi</p>
        <div className="hero-row">
          <div>
            <h1>Tra cứu và chinh phục Toán 9</h1>
          </div>
        </div>
      </div>
    </section>

    <section className="stats-grid" aria-label="Thống kê ngân hàng">
      <div className="stat-card"><span className="stat-icon" aria-hidden="true">∑</span><div><div className="stat-number">{questions ?? "—"}</div><div className="stat-label">Bài toán trong ngân hàng</div></div></div>
      <div className="stat-card"><span className="stat-icon" aria-hidden="true">▤</span><div><div className="stat-number">{exams ?? "—"}</div><div className="stat-label">Đề thi được lưu trữ</div></div></div>
      <div className="stat-card"><span className="stat-icon" aria-hidden="true">◇</span><div><div className="stat-number">{topics ?? "—"}</div><div className="stat-label">Chuyên đề kiến thức</div></div></div>
      <div className="stat-card"><span className="stat-icon" aria-hidden="true">∿</span><div><div className="stat-number">{methodQuestions ?? "—"}</div><div className="stat-label">Bài toán có phương pháp giải</div></div></div>
    </section>

    <section id="kham-pha">
      <div className="section-heading">
        <div><p className="section-kicker">Khám phá tri thức</p><h2>Công cụ học tập và tra cứu</h2><p className="section-desc">Tổ chức kiến thức theo nội dung, nguồn và phương pháp giải.</p></div>
      </div>
      <div className="feature-grid">
        <Link className="feature-card" href="/search"><span className="feature-icon" aria-hidden="true">⌕</span><h3>Tra cứu bài toán</h3><p>Tìm kiếm theo mã bài hoặc nội dung đề toán trong ngân hàng dữ liệu.</p><span className="feature-arrow">Mở tra cứu →</span></Link>
        <Link className="feature-card" href="/exams"><span className="feature-icon" aria-hidden="true">▤</span><h3>Đề thi tuyển chọn</h3><p>Tra cứu đề thi theo địa phương, năm học, cấp thi và đơn vị tổ chức.</p><span className="feature-arrow">Xem danh sách đề thi →</span></Link>
        <Link className="feature-card" href="/practice"><span className="feature-icon" aria-hidden="true">✎</span><h3>Phòng luyện giải</h3><p>Giải bài trực tiếp, lưu lời giải, nộp bài và nhận hỗ trợ từ trợ lý AI.</p><span className="feature-arrow">Bắt đầu luyện giải →</span></Link>
        <Link className="feature-card" href="/topics"><span className="feature-icon" aria-hidden="true">◇</span><h3>Chuyên đề kiến thức</h3><p>Học theo từng chuyên đề, nắm phạm vi kiến thức, nền tảng và các dạng toán trọng tâm.</p><span className="feature-arrow">Khám phá chuyên đề →</span></Link>
        <Link className="feature-card" href="/methods"><span className="feature-icon" aria-hidden="true">∑</span><h3>Phương pháp giải toán</h3><p>Tra cứu các phương pháp, kỹ thuật và hướng tiếp cận để giải bài toán nâng cao.</p><span className="feature-arrow">Khám phá phương pháp →</span></Link>
        <Link className="feature-card" href="/solutions"><span className="feature-icon" aria-hidden="true">✓</span><h3>Thư viện lời giải</h3><p>Tham khảo lời giải đã lưu, xem trạng thái kiểm chứng và đối chiếu các cách lập luận.</p><span className="feature-arrow">Xem lời giải mẫu →</span></Link>
        <Link className="feature-card" href="/handbook"><span className="feature-icon" aria-hidden="true">▤</span><h3>Sổ tay kiến thức</h3><p>Tra cứu khái niệm, công thức, lưu ý và ví dụ trọng tâm của Toán 9.</p><span className="feature-arrow">Mở sổ tay kiến thức →</span></Link>
        <Link className="feature-card" href="/principles"><span className="feature-icon" aria-hidden="true">⌘</span><h3>Nguyên lý toán học</h3><p>Học các nguyên lý nền tảng như Dirichlet, chẵn lẻ, bất biến, cực hạn và quy nạp qua ví dụ có lời giải.</p><span className="feature-arrow">Khám phá nguyên lý →</span></Link>
      </div>
    </section>

    <div className="trust-strip"><span className="trust-icon" aria-hidden="true">✓</span><span><strong>Nguyên tắc dữ liệu:</strong> Nội dung cần được kiểm chứng sẽ có trạng thái rõ ràng. Hệ thống hỗ trợ tra cứu và học tập; không tự xác nhận nguồn hoặc tính đúng đắn của lời giải.</span></div>
  </main>;
}
