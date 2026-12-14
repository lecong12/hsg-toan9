import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export default async function Home() {
  const supabase = await createSupabaseServerClient();
  const [{ count: questions }, { count: exams }] = await Promise.all([
    supabase.from("questions").select("*", { count: "exact", head: true }).eq("publication_status", "PUBLISHED"),
    supabase.from("exams").select("*", { count: "exact", head: true }).eq("publication_status", "PUBLISHED")
  ]);
  return <main>
    <p className="muted">NGÂN HÀNG TRI THỨC TOÁN HỌC</p>
    <h1>HSG Toán 9</h1>
    <p>Tra cứu đề thi, bài toán, lời giải, chuyên đề và phương pháp dành cho học sinh giỏi Toán lớp 9.</p>
    <section style={{display:"flex",gap:32,margin:"32px 0"}}><div><strong>{questions ?? "—"}</strong><div className="muted">Bài toán đã công bố</div></div><div><strong>{exams ?? "—"}</strong><div className="muted">Đề thi đã công bố</div></div></section>
    <p><Link href="/search">Tra cứu ngân hàng →</Link></p>
    <p className="muted">Nội dung chưa được kiểm chứng sẽ được gắn trạng thái rõ ràng; AI chỉ hỗ trợ, không tự xác nhận nguồn.</p>
  </main>;
}
