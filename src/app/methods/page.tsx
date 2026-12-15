import Link from "next/link";
import { getMethodRows } from "@/lib/public-data-cache";

type MethodRow = { workbook_method: string | null; workbook_set: string | null };

export default async function MethodsPage() {
  let rows: MethodRow[] = [];
  let error = false;
  try {
    rows = (await getMethodRows()) as MethodRow[];
  } catch {
    error = true;
  }

  const methods = new Map<string, { count: number; sets: Set<string> }>();
  for (const row of rows) {
    const name = row.workbook_method?.trim();
    if (!name) continue;
    const current = methods.get(name) ?? { count: 0, sets: new Set<string>() };
    current.count += 1;
    if (row.workbook_set?.trim()) current.sets.add(row.workbook_set.trim());
    methods.set(name, current);
  }
  const items = [...methods.entries()].sort((a, b) => a[0].localeCompare(b[0], "vi"));

  return (
    <main>
      <div className="page-intro">
        <p className="eyebrow">Kho đề · Công cụ tư duy</p>
        <h1>Phương pháp giải toán</h1>
        <p>Hệ thống các phương pháp và hướng tiếp cận được ghi nhận trong lời giải, giúp học sinh lựa chọn công cụ phù hợp khi giải toán nâng cao.</p>
      </div>
      {error ? (
        <div className="empty-state"><strong>Chưa tải được danh mục phương pháp</strong>Vui lòng thử tải lại trang sau.</div>
      ) : items.length ? (
        <>
          <div className="section-heading">
            <div><p className="section-kicker">Danh mục phương pháp</p><h2>{items.length} phương pháp được ghi nhận</h2><p className="section-desc">Số lượng bài toán và bộ đề liên quan được tổng hợp từ dữ liệu hiện có.</p></div>
          </div>
          <div className="topic-grid">
            {items.map(([name, info]) => (
              <article className="topic-card" key={name}>
                <div className="topic-card-top"><span className="result-code">PHƯƠNG PHÁP</span><span className="topic-status">{info.count} bài toán</span></div>
                <h2>{name}</h2>
                <p>Phương pháp này được gắn với {info.count} bài toán trong kho dữ liệu.</p>
                {info.sets.size > 0 && <p><strong>Bộ đề:</strong> {[...info.sets].sort((a, b) => a.localeCompare(b, "vi")).join(", ")}</p>}
                <div className="topic-actions"><Link className="exam-document-link" href={`/search?method=${encodeURIComponent(name)}`}>Tìm bài toán áp dụng →</Link></div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state"><strong>Chưa có dữ liệu phương pháp</strong>Danh mục sẽ được hiển thị khi các bài toán được bổ sung thông tin phương pháp giải trong kho dữ liệu.</div>
      )}
      <p className="back-link"><Link href="/">← Trở về trang chủ</Link></p>
    </main>
  );
}
