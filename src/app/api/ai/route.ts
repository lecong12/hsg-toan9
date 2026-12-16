import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export const maxDuration=45;
const schema=z.object({prompt:z.string().min(5).max(6000),context:z.string().max(12000).optional(),purpose:z.enum(["tutor","hint","review","solution","similarity"]).default("tutor")});
const purposes={
 tutor:"Hướng dẫn học sinh tư duy, giải thích vừa đủ theo câu hỏi.",
 hint:"Chỉ đưa gợi ý theo từng nấc, không tiết lộ toàn bộ lời giải khi học sinh chưa yêu cầu.",
 review:"Kiểm tra lời giải học sinh theo từng bước; chỉ rõ bước đúng, bước sai, chỗ thiếu căn cứ và cách sửa. Không tự nhận đây là điểm chính thức.",
 solution:"Trình bày lời giải đầy đủ, chính xác, ưu tiên kiến thức và phương pháp THCS; kiểm tra điều kiện và kết luận.",
 similarity:"Phân tích bản chất toán học và gợi ý dạng bài tương tự; không bịa nguồn hoặc mã bài."
} as const;
export async function POST(req:NextRequest){
 const parsed=schema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Dữ liệu yêu cầu không hợp lệ."},{status:400});
 if(!process.env.OPENAI_API_KEY)return NextResponse.json({error:"AI chưa được cấu hình."},{status:503});
 const supabase=await createSupabaseServerClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return NextResponse.json({error:"Đăng nhập để sử dụng trợ lý AI."},{status:401});
 const since=new Date(Date.now()-60000).toISOString();
 const {count,error:countError}=await supabase.from("ai_usage_events").select("id",{count:"exact",head:true}).gte("created_at",since);
 if(countError)return NextResponse.json({error:"Không thể kiểm tra hạn mức AI."},{status:503});
 if((count??0)>=12)return NextResponse.json({error:"Bạn đã sử dụng 12 lượt AI trong một phút. Vui lòng thử lại sau."},{status:429});
 const {error:usageError}=await supabase.from("ai_usage_events").insert({user_id:user.id,purpose:parsed.data.purpose});
 if(usageError)return NextResponse.json({error:"Không thể ghi nhận lượt sử dụng AI."},{status:503});
 try{
  const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{Authorization:"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({
   model:process.env.OPENAI_MODEL||"gpt-6",
   input:[
    {role:"system",content:"Bạn là trợ lý bồi dưỡng học sinh giỏi Toán lớp 9. Ưu tiên phương pháp THCS, lập luận chặt chẽ, nêu điều kiện và tự kiểm tra kết quả. "+purposes[parsed.data.purpose]+" Không bịa nguồn, định lý hoặc dữ kiện. Phân biệt rõ nhận xét tham khảo của AI với kết quả chấm chính thức. Khi kiểm tra lời giải, chấp nhận mọi cách giải đúng và tương đương, không ép theo một đáp án mẫu. Luôn viết công thức toán bằng LaTeX: dùng \\( ... \\) cho công thức trong dòng và \\[ ... \\] cho công thức riêng dòng; dùng \\frac, \\sqrt, \\begin{cases}, \\begin{pmatrix}, \\sum, \\int và các ký hiệu LaTeX phù hợp."},
    {role:"user",content:"Ngữ cảnh bài toán và bài làm:\n"+(parsed.data.context??"Không có")+"\n\nYêu cầu:\n"+parsed.data.prompt}
   ]
  })});
  const data=await response.json();
  if(!response.ok)return NextResponse.json({error:"Dịch vụ AI gặp lỗi. Vui lòng thử lại sau."},{status:502});
  const output=data.output?.flatMap((item:{content?:{type:string;text?:string}[]})=>item.content??[]).filter((item:{type:string})=>item.type==="output_text").map((item:{text?:string})=>item.text).join("\n")??"";
  if(!output)return NextResponse.json({error:"AI chưa trả về nội dung. Vui lòng thử lại."},{status:502});
  return NextResponse.json({output});
 }catch{return NextResponse.json({error:"Không thể kết nối dịch vụ AI."},{status:502});}
}
