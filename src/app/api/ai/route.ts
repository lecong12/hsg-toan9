import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
const schema = z.object({ prompt: z.string().min(5).max(12000), context: z.string().max(20000).optional() });
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu yêu cầu không hợp lệ." }, { status: 400 });
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "AI chưa được cấu hình." }, { status: 503 });
  const response = await fetch("https://api.openai.com/v1/responses", {
    method:"POST", headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,"Content-Type":"application/json"},
    body:JSON.stringify({model:process.env.OPENAI_MODEL || "gpt-6",input:[
      {role:"system",content:"Bạn là trợ lý HSG Toán 9. Ưu tiên phương pháp THCS, giải chính xác, nêu điều kiện và kiểm tra kết quả. Phân biệt dữ liệu nguồn với suy luận. Không khẳng định bài/đáp án đã được xác minh nếu nguồn không nói vậy."},
      {role:"user",content:`Ngữ cảnh ngân hàng (nếu có):\n${parsed.data.context ?? "Không có"}\n\nYêu cầu:\n${parsed.data.prompt}`}
    ]})
  });
  const data = await response.json();
  if (!response.ok) return NextResponse.json({error:"Dịch vụ AI gặp lỗi."},{status:502});
  const output = data.output?.flatMap((item: {content?:{type:string;text?:string}[]})=>item.content??[]).filter((c:{type:string})=>c.type==="output_text").map((c:{text?:string})=>c.text).join("\n") ?? "";
  return NextResponse.json({ output });
}
