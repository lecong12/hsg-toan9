import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 45;

const schema = z.object({
  image: z.string().min(100).max(8_000_000),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ảnh không hợp lệ. Hãy chọn ảnh PNG, JPG hoặc WEBP dưới 6 MB." }, { status: 400 });
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "Chưa cấu hình OPENAI_API_KEY trên máy chủ." }, { status: 503 });

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Đăng nhập để sử dụng nhận diện công thức." }, { status: 401 });

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count, error: countError } = await supabase.from("ai_usage_events").select("id", { count: "exact", head: true }).gte("created_at", since);
  if (countError) return NextResponse.json({ error: "Không thể kiểm tra hạn mức AI." }, { status: 503 });
  if ((count ?? 0) >= 12) return NextResponse.json({ error: "Bạn đã sử dụng 12 lượt AI trong một phút. Vui lòng thử lại sau." }, { status: 429 });
  const { error: usageError } = await supabase.from("ai_usage_events").insert({ user_id: user.id, purpose: "equation_ocr" });
  if (usageError) return NextResponse.json({ error: "Không thể ghi nhận lượt sử dụng AI." }, { status: 503 });

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_VISION_MODEL || process.env.OPENAI_MODEL || "gpt-6",
        input: [{ role: "user", content: [
          { type: "input_text", text: [
            "Bạn là hệ thống OCR tài liệu Toán bằng tiếng Việt. Chép lại trung thực toàn bộ nội dung nhìn thấy trong ảnh, đặc biệt là công thức và ký hiệu toán học.",
            "Không giải bài, không diễn giải, không tự sửa đề và không suy đoán phần bị mờ.",
            "Giữ nguyên thứ tự, số câu, ý a), b), điều kiện, dấu ngoặc và cấu trúc xuống dòng.",
            "Viết công thức bằng LaTeX: dùng \\( ... \\) cho công thức trong dòng và \\[ ... \\] cho công thức riêng dòng.",
            "Phân số dùng \\frac{...}{...}; căn dùng \\sqrt{...}; số mũ/chỉ số dùng ^{...}/_{...}; hệ phương trình dùng \\begin{cases}...\\end{cases}.",
            "Giữ nguyên văn bản tiếng Việt có dấu. Nếu ký tự thực sự không đọc được, ghi [không rõ] đúng vị trí.",
            "Chỉ trả về nội dung đã nhận diện, không thêm lời dẫn."
          ].join("\n") },
          { type: "input_image", image_url: "data:" + parsed.data.mimeType + ";base64," + parsed.data.image, detail: "high" }
        ] }]
      })
    });
    const data = await response.json();
    if (!response.ok) {
      const detail = data.error?.message;
      return NextResponse.json({ error: detail ? "Dịch vụ OCR báo lỗi: " + String(detail).slice(0, 220) : "Dịch vụ OCR gặp lỗi." }, { status: 502 });
    }
    const output = data.output?.flatMap((item: { content?: { type: string; text?: string }[] }) => item.content ?? [])
      .filter((item: { type: string }) => item.type === "output_text")
      .map((item: { text?: string }) => item.text).join("\n").trim() ?? "";
    if (!output) return NextResponse.json({ error: "AI không nhận diện được nội dung trong ảnh." }, { status: 502 });
    return NextResponse.json({ output });
  } catch {
    return NextResponse.json({ error: "Không thể kết nối dịch vụ nhận diện công thức." }, { status: 502 });
  }
}
