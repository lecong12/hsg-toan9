import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("start"),questionId:z.string().uuid()}),
 z.object({action:z.literal("save"),attemptId:z.string().uuid(),answerText:z.string().max(50000),answerLatex:z.string().max(50000).default("")}),
 z.object({action:z.literal("submit"),attemptId:z.string().uuid(),answerText:z.string().max(50000),answerLatex:z.string().max(50000).default("")})
]);
export async function POST(request:NextRequest){
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Dữ liệu bài làm không hợp lệ."},{status:400});
 const supabase=await createSupabaseServerClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return NextResponse.json({error:"Vui lòng đăng nhập để lưu và nộp bài."},{status:401});
 if(parsed.data.action==="start"){
  const {data:question,error:questionError}=await supabase.from("questions").select("id").eq("id",parsed.data.questionId).maybeSingle();
  if(questionError||!question)return NextResponse.json({error:"Không tìm thấy bài toán hoặc bạn không có quyền truy cập."},{status:404});
  const {data,error}=await supabase.from("practice_attempts").insert({user_id:user.id,question_id:parsed.data.questionId}).select("id,started_at").single();
  if(error||!data)return NextResponse.json({error:"Không thể tạo lượt làm bài."},{status:500});
  return NextResponse.json({attemptId:data.id,startedAt:data.started_at});
 }
 const values={answer_text:parsed.data.answerText,answer_latex:parsed.data.answerLatex};
 if(parsed.data.action==="save"){
  const {data,error}=await supabase.from("practice_attempts").update(values).eq("id",parsed.data.attemptId).eq("user_id",user.id).eq("status","draft").select("id,last_saved_at").maybeSingle();
  if(error)return NextResponse.json({error:"Không thể lưu bài làm."},{status:500});
  if(!data)return NextResponse.json({error:"Lượt làm bài không còn ở trạng thái bản nháp."},{status:409});
  return NextResponse.json({attemptId:data.id,savedAt:data.last_saved_at});
 }
 const {data,error}=await supabase.from("practice_attempts").update({...values,status:"submitted"}).eq("id",parsed.data.attemptId).eq("user_id",user.id).eq("status","draft").select("id,submitted_at,time_spent_seconds").maybeSingle();
 if(error)return NextResponse.json({error:"Không thể nộp bài. Hãy kiểm tra nội dung và thử lại."},{status:500});
 if(!data)return NextResponse.json({error:"Bài đã nộp hoặc lượt làm bài không tồn tại."},{status:409});
 return NextResponse.json({attemptId:data.id,submittedAt:data.submitted_at,timeSpentSeconds:data.time_spent_seconds});
}
