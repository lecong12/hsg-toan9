import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import MathText from "@/components/math-text";
type Attempt={id:string;question_id:string;status:string;created_at:string;time_spent_seconds:number|null;questions:{business_code:string;original_statement:string;normalized_statement:string|null}|null;practice_feedback:{id:string;score:number|null;max_score:number|null;confidence:number|null;feedback:string;status:string;created_at:string}[]};
export default async function PracticeHistoryPage(){
 const supabase=await createSupabaseServerClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth?next=/practice");
 const {data,error}=await supabase.from("practice_attempts").select("id,question_id,status,created_at,time_spent_seconds,questions(business_code,original_statement,normalized_statement),practice_feedback(id,score,max_score,confidence,feedback,status,created_at)").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
 const attempts=(data??[]) as unknown as Attempt[];
 return <main><div className="page-intro"><p className="eyebrow">Không gian học tập cá nhân</p><h1>Lịch sử luyện tập</h1><p>Theo dõi các bài đã làm, trạng thái nộp và nhận xét đánh giá.</p></div>
  <div className="practice-summary"><div><strong>{attempts.length}</strong><span>Lượt làm gần đây</span></div><div><strong>{attempts.filter(x=>x.status!=="draft").length}</strong><span>Đã nộp</span></div><div><strong>{attempts.filter(x=>x.status==="graded"||x.status==="reviewed").length}</strong><span>Đã đánh giá</span></div></div>
  {error?<div className="empty-state"><strong>Chưa tải được lịch sử luyện tập</strong>Vui lòng tải lại trang sau ít phút.</div>:attempts.length?<div className="practice-list">{attempts.map(a=>{const q=a.questions;const latest=a.practice_feedback?.[0];return <article className="practice-card" key={a.id}>
   <div className="practice-card-head"><span className="result-code">{q?.business_code??"Bài toán"}</span><span className={"practice-status status-"+a.status}>{a.status==="draft"?"Bản nháp":a.status==="submitted"?"Đã nộp":a.status==="graded"?"Đã chấm":"Đã duyệt"}</span></div>
   <div className="practice-question"><MathText content={q?.normalized_statement||q?.original_statement||"Không còn nội dung đề bài."}/></div>
   <div className="practice-meta"><span>Bắt đầu: {new Date(a.created_at).toLocaleString("vi-VN")}</span>{a.time_spent_seconds!==null&&<span>Thời gian: {Math.floor(a.time_spent_seconds/60)} phút</span>}</div>
   {latest?<div className="practice-feedback"><strong>Đánh giá gần nhất: {latest.score??"Chưa có điểm"}{latest.max_score!==null?" / "+latest.max_score:""}</strong><p>{latest.feedback}</p>{latest.confidence!==null&&<small>Độ tin cậy: {Math.round(latest.confidence*100)}%</small>}</div>:<p className="practice-pending">{a.status==="draft"?"Bài đang ở trạng thái bản nháp.":"Bài đã nộp và đang chờ đánh giá."}</p>}
   {a.status==="draft"&&<Link className="solve-card-link" href={"/solve/"+a.question_id}>Tiếp tục làm bài →</Link>}
  </article>;})}</div>:<div className="empty-state"><strong>Chưa có lượt luyện tập nào</strong>Hãy chọn một bài trong Kho đề để bắt đầu giải trực tuyến.<p><Link className="button-primary" href="/search">Tìm bài toán</Link></p></div>}
 </main>;
}
