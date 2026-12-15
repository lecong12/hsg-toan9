import Link from "next/link";

export default function PracticeHomePage() {
  return <main>
    <div className="page-intro">
      <p className="eyebrow">Không gian học tập cá nhân</p>
      <h1>Phòng luyện tập</h1>
      <p>Chọn cách luyện tập phù hợp: giải từng bài toán, làm đề thi hoặc xem lại kết quả đã thực hiện.</p>
    </div>
    <section className="practice-entry-grid" aria-label="Chọn hoạt động luyện tập">
      <Link className="practice-entry-card practice-entry-primary" href="/search">
        <span className="feature-icon" aria-hidden="true">✎</span>
        <h2>Luyện tập theo bài toán</h2>
        <p>Chọn một bài trong ngân hàng, trình bày lời giải từng bước, lưu bản nháp, nộp bài và nhận hỗ trợ từ AI.</p>
        <span className="feature-arrow">Chọn bài để luyện tập →</span>
      </Link>
      <Link className="practice-entry-card" href="/exams">
        <span className="feature-icon" aria-hidden="true">▤</span>
        <h2>Làm đề thi</h2>
        <p>Chọn đề thi học sinh giỏi theo địa phương, năm học và cấp thi; xem các câu hỏi có dữ liệu và bắt đầu làm bài.</p>
        <span className="feature-arrow">Chọn đề thi →</span>
      </Link>
      <Link className="practice-entry-card" href="/practice/history">
        <span className="feature-icon" aria-hidden="true">◷</span>
        <h2>Lịch sử và kết quả</h2>
        <p>Xem các bài đã làm, bản nháp, bài đã nộp, điểm đánh giá và nhận xét theo từng bước giải.</p>
        <span className="feature-arrow">Xem lịch sử luyện tập →</span>
      </Link>
    </section>
    <div className="trust-strip"><span className="trust-icon" aria-hidden="true">✓</span><span><strong>Lưu ý:</strong> Muốn lưu bài làm, nộp bài và đồng bộ giữa các thiết bị, hãy đăng nhập tài khoản học sinh.</span></div>
  </main>;
}
