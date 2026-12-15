import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import MathText from "@/components/math-text";
import ClearExamFilters from "@/components/clear-exam-filters";

type Exam = {
  id:string; business_code:string; title:string; school_year:string|null; province:string|null;
  exam_level:string|null; organizer:string|null; exam_type:string|null; duration:string|null;
  verification_status:string|null; publication_status:string;
  document:{file_url:string|null;original_filename:string|null}|{file_url:string|null;original_filename:string|null}[]|null;
  source:{url:string|null}|{url:string|null}[]|null;
};
const norm=(value:unknown)=>String(value??"").toLocaleLowerCase("vi")
  .normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
const unique=(values:(string|null)[])=>[...new Set(values.filter((v):v is string=>!!v?.trim()))].sort((a,b)=>a.localeCompare(b,"vi"));

export default async function ExamsPage({searchParams}:{searchParams:Promise<{
  q?:string;province?:string;year?:string;level?:string;kind?:string;verification?:string;page?:string;
}>}) {
  const p=await searchParams,q=p.q?.trim()??"",province=p.province??"",year=p.year??"";
  const level=p.level??"",kind=p.kind??"",verification=p.verification??"";
  const requestedPage=Math.max(1,Number.parseInt(p.page??"1",10)||1),pageSize=24;
  const supabase=await createSupabaseServerClient();
  // Khởi chạy đồng thời danh sách đề và các danh mục lọc để tránh waterfall truy vấn.
  const examsPromise=supabase.from("exams")
    .select("id,business_code,title,school_year,province,exam_level,organizer,exam_type,duration,verification_status,publication_status,document:documents(file_url,original_filename),source:sources(url)")
    .order("school_year",{ascending:false}).order("province",{ascending:true}).range(0,1999);
  const [examsResult,provinceRows,yearRows,levelRows,kindRows,verificationRows]=await Promise.all([
    examsPromise,
    supabase.from("exams").select("province").not("province","is",null).order("province").range(0,1999),
    supabase.from("exams").select("school_year").not("school_year","is",null).order("school_year").range(0,1999),
    supabase.from("exams").select("exam_level").not("exam_level","is",null).order("exam_level").range(0,1999),
    supabase.from("exams").select("exam_type").not("exam_type","is",null).order("exam_type").range(0,1999),
    supabase.from("exams").select("verification_status").not("verification_status","is",null).order("verification_status").range(0,1999)
  ]);
  const {data,error}=examsResult;
  const all=(data??[]) as Exam[];
  const provinces=unique((provinceRows.data??[]).map(x=>x.province)),years=unique((yearRows.data??[]).map(x=>x.school_year));
  const levels=unique((levelRows.data??[]).map(x=>x.exam_level)),kinds=unique((kindRows.data??[]).map(x=>x.exam_type));
  const verifications=unique((verificationRows.data??[]).map(x=>x.verification_status));
  const terms=norm(q).split(/\s+/).filter(Boolean);
  const filtered=all.filter(x=>{
    const haystack=norm([x.business_code,x.title,x.organizer,x.province,x.school_year,x.exam_level,x.exam_type,x.duration,x.verification_status,x.publication_status,(Array.isArray(x.document)?x.document[0]:x.document)?.original_filename].join(" "));
    return terms.every(t=>haystack.includes(t))&&(!province||x.province===province)&&(!year||x.school_year===year)&&
      (!level||x.exam_level===level)&&(!kind||x.exam_type===kind)&&(!verification||x.verification_status===verification);
  });
  const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize)),page=Math.min(requestedPage,pageCount);
  const exams=filtered.slice((page-1)*pageSize,page*pageSize);
  const getPdfUrl=(exam:Exam)=>{const docs=Array.isArray(exam.document)?exam.document:exam.document?[exam.document]:[];const sources=Array.isArray(exam.source)?exam.source:exam.source?[exam.source]:[];return [...docs.map(doc=>doc.file_url),...sources.map(source=>source.url)].find((url):url is string=>!!url && /\.pdf(?:[?#]|$)/i.test(url))??null;};
  const query=(next:number)=>{const params=new URLSearchParams();for(const [k,v] of Object.entries({q,province,year,level,kind,verification}))if(v)params.set(k,v);params.set("page",String(next));return "/exams?"+params.toString();};
  const select=(name:string,label:string,items:string[],value:string)=><label className="filter-field"><span>{label}</span><select className="search-input" name={name} defaultValue={value}><option value="">Tất cả</option>{items.map(v=><option key={v} value={v}>{v}</option>)}</select></label>;
  return <main>
    <div className="page-intro"><p className="eyebrow">Ngân hàng tri thức · Tuyển tập đề thi</p><h1>Đề thi học sinh giỏi Toán 9</h1>
      <p>Tìm theo nhiều từ khóa và kết hợp lọc địa phương, năm học, cấp thi, loại kỳ thi và tình trạng kiểm chứng.</p></div>
    <section className="search-panel"><form key={[q,province,year,level,kind,verification].join("|")} className="exam-filter exam-filter-advanced" action="/exams">
      <label className="filter-field filter-keywords"><span>Từ khóa</span><input className="search-input" name="q" defaultValue={q} placeholder="Mã đề, tên đề, tỉnh, đơn vị tổ chức, năm học..."/></label>
      {select("province","Tỉnh / thành",provinces,province)}
      {select("year","Năm học",years,year)}
      {select("level","Cấp thi",levels,level)}
      {select("kind","Loại kỳ thi",kinds,kind)}
      {select("verification","Trạng thái kiểm chứng",verifications,verification)}
      <div className="filter-actions"><button className="search-submit" type="submit">Tìm đề thi</button><ClearExamFilters /></div>
    </form></section>
    <p className="result-summary">Tìm thấy <strong>{filtered.length}</strong> đề thi · Trang {page}/{pageCount}.</p>
    {error?<div className="empty-state"><strong>Chưa tải được danh sách đề thi</strong>Kiểm tra kết nối hoặc quyền đọc dữ liệu.</div>:
      exams.length?<div className="exam-grid">{exams.map(exam=><article className="exam-card" key={exam.id}>
        <div className="exam-card-top"><span className="result-code">{exam.business_code}</span><span className={exam.publication_status==="PUBLISHED"?"status-published":"status-draft"}>{exam.publication_status==="PUBLISHED"?"Đã công bố":"Chưa kiểm chứng · Bản nhập"}</span></div>
        {getPdfUrl(exam)?<a className="exam-document-link exam-document-link-primary" href={getPdfUrl(exam)!} target="_blank" rel="noopener noreferrer">▤ Mở PDF đề thi gốc ↗</a>:<span className="exam-verification">Chưa có link PDF trực tiếp</span>}
        <h2><MathText content={exam.title} /></h2><div className="exam-meta">{exam.province&&<span>⌖ {exam.province}</span>}{exam.school_year&&<span>▦ Năm học {exam.school_year}</span>}
          {exam.exam_level&&<span>◇ {exam.exam_level}</span>}{exam.exam_type&&<span>{exam.exam_type}</span>}{exam.duration&&<span>◷ {exam.duration}</span>}</div>
        {exam.organizer&&<p className="exam-organizer">Đơn vị tổ chức: {exam.organizer}</p>}
        {exam.verification_status&&<p className="exam-verification">Tình trạng kiểm chứng: {exam.verification_status}</p>}

      </article>)}</div>:<div className="empty-state"><strong>Không tìm thấy đề thi phù hợp</strong>Thử bỏ bớt điều kiện lọc hoặc thay đổi từ khóa.</div>}
    {pageCount>1&&<nav className="pagination" aria-label="Phân trang">{page>1&&<Link href={query(page-1)}>← Trước</Link>}<span>Trang {page} / {pageCount}</span>{page<pageCount&&<Link href={query(page+1)}>Tiếp →</Link>}</nav>}
    <p className="back-link"><Link href="/">← Trở về trang chủ</Link></p>
  </main>;
}
