import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import MathText from "@/components/math-text";

type Question = {
  id: string; business_code: string; original_statement: string | null;
  normalized_statement: string | null; topic: string | null; problem_type: string | null;
  difficulty: string | null; publication_status: string; source_exam_id: string | null;
  school_year: string | null; province: string | null; question_number: string | null;
  workbook_method: string | null; workbook_set: string | null;
  verification_status: string | null; digitization_status: string | null;
  source_description: string | null; notes: string | null;
  solutions: { content: string; origin: string; verification_status: string | null; source_description: string | null; is_preferred: boolean }[];
};
const norm = (value: unknown) => String(value ?? "").toLocaleLowerCase("vi")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => !!v?.trim()))]
  .sort((a,b)=>a.localeCompare(b,"vi"));

// Shared MathText handles subpart separation and equation-system layout.
function formatStatement(statement: string) {
  return <div className="question-rendered"><MathText content={statement} /></div>;
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{
  q?: string; province?: string; year?: string; topic?: string; type?: string;
  difficulty?: string; verification?: string; digitization?: string; page?: string;
}> }) {
  const p = await searchParams;
  const q=p.q?.trim()??"", province=p.province??"", year=p.year??"", topic=p.topic??"";
  const type=p.type??"", difficulty=p.difficulty??"", verification=p.verification??"", digitization=p.digitization??"";
  const requestedPage=Math.max(1,Number.parseInt(p.page??"1",10)||1), pageSize=30;
  const supabase=await createSupabaseServerClient();
  // Khởi chạy đồng thời dữ liệu chính và các danh mục lọc để tránh waterfall truy vấn.
  const questionsPromise=supabase.from("questions")
    .select("id,business_code,original_statement,normalized_statement,topic,problem_type,difficulty,publication_status,source_exam_id,school_year,province,question_number,workbook_method,workbook_set,verification_status,digitization_status,source_description,notes,solutions(content,origin,verification_status,source_description,is_preferred)")
    .order("business_code",{ascending:true}).range(0,1999);
  const [questionsResult,provinceRows,yearRows,topicRows,typeRows,difficultyRows,verificationRows,digitizationRows]=await Promise.all([
    questionsPromise,
    supabase.from("questions").select("province").not("province","is",null).order("province").range(0,1999),
    supabase.from("questions").select("school_year").not("school_year","is",null).order("school_year").range(0,1999),
    supabase.from("questions").select("topic").not("topic","is",null).order("topic").range(0,1999),
    supabase.from("questions").select("problem_type").not("problem_type","is",null).order("problem_type").range(0,1999),
    supabase.from("questions").select("difficulty").not("difficulty","is",null).order("difficulty").range(0,1999),
    supabase.from("questions").select("verification_status").not("verification_status","is",null).order("verification_status").range(0,1999),
    supabase.from("questions").select("digitization_status").not("digitization_status","is",null).order("digitization_status").range(0,1999)
  ]);
  const {data,error}=questionsResult;
  const all=(data??[]) as Question[];
  const provinces=unique((provinceRows.data??[]).map(x=>x.province)), years=unique((yearRows.data??[]).map(x=>x.school_year));
  const topics=unique((topicRows.data??[]).map(x=>x.topic)), types=unique((typeRows.data??[]).map(x=>x.problem_type));
  const difficulties=unique((difficultyRows.data??[]).map(x=>x.difficulty)), verifications=unique((verificationRows.data??[]).map(x=>x.verification_status));
  const digitizations=unique((digitizationRows.data??[]).map(x=>x.digitization_status));
  const terms=norm(q).split(/\s+/).filter(Boolean);
  const filtered=all.filter(x=>{
    const haystack=norm([x.business_code,x.original_statement,x.normalized_statement,x.topic,x.problem_type,
      x.difficulty,x.publication_status,x.school_year,x.province,x.question_number,x.workbook_method,
      x.workbook_set,x.verification_status,x.digitization_status,x.source_description,x.notes].join(" "));
    return terms.every(term=>haystack.includes(term)) &&
      (!province||x.province===province)&&(!year||x.school_year===year)&&(!topic||x.topic===topic)&&
      (!type||x.problem_type===type)&&(!difficulty||x.difficulty===difficulty)&&
      (!verification||x.verification_status===verification)&&(!digitization||x.digitization_status===digitization);
  });
  const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize)), page=Math.min(requestedPage,pageCount);
  const results=filtered.slice((page-1)*pageSize,page*pageSize);
  const examIds=[...new Set(results.map(x=>x.source_exam_id).filter((v):v is string=>!!v))];
  const examPdfRows=examIds.length?await supabase.from("exams")
    .select("id,document:documents(file_url),source:sources(url)").in("id",examIds):{data:[]};
  const pdfByExam=new Map<string,string|null>(((examPdfRows.data??[]) as {
    id:string;
    document:{file_url:string|null}|{file_url:string|null}[]|null;
    source:{url:string|null}|{url:string|null}[]|null;
  }[]).map((exam)=>[
    exam.id,[
      ...(Array.isArray(exam.document)?exam.document:exam.document?[exam.document]:[]).map(doc=>doc.file_url),
      ...(Array.isArray(exam.source)?exam.source:exam.source?[exam.source]:[]).map(source=>source.url)
    ].find((url):url is string=>!!url && /\.pdf(?:[?#]|$)/i.test(url))??null
  ] as const));
  const query=(next:number)=>{const params=new URLSearchParams();for(const [k,v] of Object.entries({q,province,year,topic,type,difficulty,verification,digitization}))if(v)params.set(k,v);params.set("page",String(next));return "/search?"+params.toString();};
  const select=(name:string,label:string,items:string[],value:string)=><label className="filter-field"><span>{label}</span><select className="search-input" name={name} defaultValue={value}><option value="">Tất cả</option>{items.map(v=><option key={v} value={v}>{v}</option>)}</select></label>;
  return <main>
    <div className="page-intro"><p className="eyebrow">Ngân hàng tri thức · Tra cứu</p><h1>Tìm kiếm bài toán</h1>
      <p>Tìm đồng thời nhiều từ khóa trên đề gốc, đề chuẩn hóa, mã bài, dạng toán, chủ đề, nguồn và thông tin kỳ thi; kết hợp các bộ lọc.</p></div>
    <section className="search-panel">
      <form className="question-filter" action="/search">
        <label className="filter-field filter-keywords"><span>Từ khóa (có thể nhập nhiều từ)</span><input className="search-input" name="q" defaultValue={q} placeholder="Ví dụ: hình học đường tròn tiếp tuyến..." aria-label="Từ khóa tìm kiếm"/></label>
        
        {select("province","Tỉnh / thành",provinces,province)}
        {select("year","Năm học",years,year)}
        {select("topic","Chủ đề",topics,topic)}
        {select("type","Dạng toán",types,type)}
        {select("difficulty","Độ khó",difficulties,difficulty)}
        {select("verification","Trạng thái kiểm chứng",verifications,verification)}
        {select("digitization","Trạng thái số hóa",digitizations,digitization)}
        <div className="filter-actions"><button className="search-submit" type="submit">⌕ Tìm kiếm</button><Link className="filter-reset" href="/search" scroll={false}>Xóa bộ lọc</Link></div>
      </form>
    </section>
    {error?<div className="empty-state"><strong>Không thể tải dữ liệu tìm kiếm</strong>Kiểm tra kết nối hoặc quyền đọc bảng questions trên Supabase.</div>:<>
      <div className="result-toolbar"><p className="result-summary">Tìm thấy <strong>{filtered.length}</strong> bài toán · Trang {page}/{pageCount} · Mỗi trang {pageSize} kết quả.</p>
        <span className="muted">Tìm kiếm không phân biệt dấu tiếng Việt</span></div>
      <div className="results-list">{results.map((x,index)=><article className="result-card result-card-compact" key={x.id}>
        <div className="result-topline">
          <div className="result-identity"><span className="result-index">{(page-1)*pageSize+index+1}</span><span className="result-code">{x.business_code}{x.question_number?" · Câu "+x.question_number:""}</span></div>
          <span className={x.publication_status==="PUBLISHED"?"status-published":"status-draft"}>{x.publication_status==="PUBLISHED"?"Đã công bố":"Bản ghi tham khảo"}</span>
        </div>
        {x.source_exam_id&&pdfByExam.get(x.source_exam_id)&&<a className="exam-document-link exam-document-link-primary" href={pdfByExam.get(x.source_exam_id)!} target="_blank" rel="noopener noreferrer">▤ Mở PDF đề thi gốc ↗</a>}
        <div className="question-excerpt">{formatStatement(x.normalized_statement||x.original_statement||"Chưa có nguyên văn đề.")}</div>
        <div className="result-primary-meta">
          {[x.province,x.school_year&&"Năm học "+x.school_year,x.topic,x.problem_type].filter(Boolean).map((v,i)=><span key={i}>{v}</span>)}
        </div>
        <div className="result-card-footer">
          <div className="result-actions">
            {x.original_statement&&x.normalized_statement&&x.original_statement!==x.normalized_statement&&<details className="normalized-detail"><summary>Bản chuẩn hóa</summary><p><MathText content={x.normalized_statement} /></p></details>}
            {x.solutions?.length>0&&<details className="solution-detail"><summary>Lời giải ({x.solutions.length})</summary><div className="solution-list">{x.solutions.map((solution,i)=><section className="solution-item" key={i}><p className="solution-meta"><strong>{solution.origin}</strong>{solution.verification_status?` · ${solution.verification_status}`:""}{solution.is_preferred?" · Lời giải ưu tiên":""}</p><MathText content={solution.content}/>{solution.source_description&&<p className="muted">Nguồn: {solution.source_description}</p>}</section>)}</div></details>}\n            <details className="result-more"><summary>Thông tin chi tiết</summary><div className="result-more-content">
              {x.difficulty&&<p><strong>Độ khó:</strong> {x.difficulty}</p>}
              {x.verification_status&&<p><strong>Kiểm chứng:</strong> {x.verification_status}</p>}
              {x.digitization_status&&<p><strong>Số hóa:</strong> {x.digitization_status}</p>}
              {x.workbook_method&&<p><strong>Phương pháp:</strong> {x.workbook_method}</p>}
              {x.workbook_set&&<p><strong>Bộ đề:</strong> {x.workbook_set}</p>}
              {x.source_description&&<p><strong>Nguồn:</strong> {x.source_description}</p>}
              {x.notes&&<p><strong>Ghi chú:</strong> {x.notes}</p>}
            </div></details>

          </div>
        </div>
      </article>)}
      {results.length===0&&<div className="empty-state"><strong>Không tìm thấy bài toán phù hợp</strong>Thử bỏ bớt bộ lọc, đổi từ khóa hoặc nhập các từ khóa ngắn hơn.</div>}</div>
      {pageCount>1&&<nav className="pagination" aria-label="Phân trang">{page>1&&<Link href={query(page-1)}>← Trước</Link>}<span>Trang {page} / {pageCount}</span>{page<pageCount&&<Link href={query(page+1)}>Tiếp →</Link>}</nav>}
    </>}
  </main>;
}
