import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import SolveWorkbench from "@/components/solve-workbench";
export default async function SolvePage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createSupabaseServerClient();
 const {data,error}=await supabase.from("questions").select("id,business_code,original_statement,normalized_statement,topic,problem_type,difficulty,school_year").eq("id",id).maybeSingle();
 if(error||!data)notFound();
 return <main>
  <div className="page-intro"><p className="eyebrow">Kho đề · Phòng giải toán</p><h1>Giải bài toán trực tuyến</h1><p>{data.topic||data.problem_type||"Bồi dưỡng học sinh giỏi Toán 9"}{data.difficulty?" · "+data.difficulty:""}{data.school_year?" · "+data.school_year:""}</p></div>
  <div className="solve-backline"><Link href="/search">← Trở về Kho đề</Link><Link href="/practice/history">Lịch sử luyện tập →</Link></div>
  <SolveWorkbench questionId={data.id} questionCode={data.business_code} statement={data.normalized_statement||data.original_statement}/>
 </main>;
}
