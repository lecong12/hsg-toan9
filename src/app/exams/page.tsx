import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Exam = {
  id: string;
  business_code: string;
  title: string;
  school_year: string | null;
  province: string | null;
  exam_level: string | null;
  organizer: string | null;
  exam_type: string | null;
  duration: string | null;
  verification_status: string | null;
  publication_status: string;
  document: { file_url: string | null; original_filename: string | null }[];
};

export default async function ExamsPage({ searchParams }: { searchParams: Promise<{ q?: string; province?: string; year?: string }> }) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const province = params.province?.trim() ?? "";
  const year = params.year?.trim() ?? "";
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("exams")
    .select("id,business_code,title,school_year,province,exam_level,organizer,exam_type,duration,verification_status,publication_status,document:documents(file_url,original_filename)")
    .order("school_year", { ascending: false }).order("province", { ascending: true }).limit(1000);
  const allExams = (data ?? []) as Exam[];
  const provinces = [...new Set(allExams.map((exam) => exam.province).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b, "vi"));
  const matches = (value: string | null | undefined, term: string) =>
    String(value ?? "").toLocaleLowerCase("vi").includes(term.toLocaleLowerCase("vi"));
  const exams = allExams.filter((exam) =>
    (!q || [exam.business_code, exam.title, exam.organizer, exam.province, exam.school_year,
      exam.exam_level, exam.exam_type, exam.duration, exam.verification_status, exam.publication_status]
      .some((value) => matches(value, q))) &&
    (!province || matches(exam.province, province)) &&
    (!year || matches(exam.school_year, year))
  ).slice(0, 100);
  return <main>
    <div className="page-intro">
      <p className="eyebrow">Ngân hàng tri thức · Tuyển tập đề thi</p>
      <h1>Đề thi học sinh giỏi Toán 9</h1>
      <p>Tra cứu đề thi theo mã đề, tên đề, địa phương và năm học. Dữ liệu chưa kiểm chứng được ghi nhãn rõ ràng.</p>
    </div>
    <section className="search-panel">
      <form className="exam-filter">
        <input className="search-input" name="q" defaultValue={q} placeholder="Tìm theo mã đề, tên đề, tỉnh/thành, năm học, cấp thi, đơn vị..." aria-label="Tìm đề thi"/>
        <input className="search-input" name="province" defaultValue={province} list="exam-provinces" placeholder="Tỉnh/thành" aria-label="Lọc theo tỉnh thành"/>
        <datalist id="exam-provinces">{provinces.map(p=><option key={p} value={p}/>)}</datalist>
        <input className="search-input year-filter" name="year" defaultValue={year} placeholder="Năm học" aria-label="Lọc theo năm học"/>
        <button className="search-submit" type="submit">Tìm đề thi</button>
      </form>
    </section>
    <p className="result-summary">Hiển thị <strong>{exams.length}</strong> đề thi{exams.length===100 ? " (tối đa 100 kết quả)" : ""} trong ngân hàng.</p>
    {error ? <div className="empty-state"><strong>Chưa tải được danh sách đề thi</strong>Vui lòng thử tải lại trang. Nếu lỗi tiếp diễn, cần kiểm tra quyền đọc bảng exams trên Supabase.</div> :
      exams.length ? <div className="exam-grid">{exams.map(exam=><article className="exam-card" key={exam.id}>
        <div className="exam-card-top"><span className="result-code">{exam.business_code}</span><span className={exam.publication_status==="PUBLISHED"?"status-published":"status-draft"}>{exam.publication_status==="PUBLISHED"?"Đã công bố":"Chưa kiểm chứng · Bản nhập"}</span></div>
        <h2>{exam.title}</h2>
        <div className="exam-meta">
          {exam.province && <span>⌖ {exam.province}</span>}
          {exam.school_year && <span>▦ Năm học {exam.school_year}</span>}
          {exam.exam_level && <span>◇ {exam.exam_level}</span>}
          {exam.exam_type && <span>{exam.exam_type}</span>}
          {exam.duration && <span>◷ {exam.duration}</span>}
        </div>
        {exam.organizer && <p className="exam-organizer">Đơn vị tổ chức: {exam.organizer}</p>}
        {exam.verification_status && <p className="exam-verification">Tình trạng kiểm chứng: {exam.verification_status}</p>}
        {exam.document?.[0]?.file_url && <Link className="exam-document-link" href={`/exams/${exam.id}`}><span aria-hidden="true">▤</span> Xem nội dung đề thi <span aria-hidden="true">→</span></Link>}
      </article>)}</div> : <div className="empty-state"><strong>Không tìm thấy đề thi phù hợp</strong>Thử bỏ bớt điều kiện lọc hoặc thay đổi từ khóa.</div>}
    <p className="back-link"><Link href="/">← Trở về trang chủ</Link></p>
  </main>;
}
