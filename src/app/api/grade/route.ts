import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const requestSchema = z.object({ attemptId: z.string().uuid() });
const gradeSchema = z.object({
  score: z.number(),
  max_score: z.number(),
  confidence: z.number(),
  overall_feedback: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  criteria: z.array(z.object({
    criterion_id: z.string(),
    criterion_name: z.string(),
    points_awarded: z.number(),
    max_points: z.number(),
    assessment: z.string(),
    evidence: z.string()
  })),
  step_comments: z.array(z.object({
    step_number: z.number(),
    status: z.enum(["correct", "partially_correct", "incorrect", "missing", "unclear"]),
    comment: z.string(),
    correction: z.string(),
    points_awarded: z.number()
  })),
  suggested_solution: z.string()
});

const outputSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    score: { type: "number" },
    max_score: { type: "number" },
    confidence: { type: "number" },
    overall_feedback: { type: "string" },
    strengths: { type: "array", items: { type: "string" } },
    improvements: { type: "array", items: { type: "string" } },
    criteria: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        properties: {
          criterion_id: { type: "string" },
          criterion_name: { type: "string" },
          points_awarded: { type: "number" },
          max_points: { type: "number" },
          assessment: { type: "string" },
          evidence: { type: "string" }
        },
        required: ["criterion_id", "criterion_name", "points_awarded", "max_points", "assessment", "evidence"]
      }
    },
    step_comments: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        properties: {
          step_number: { type: "number" },
          status: { type: "string", enum: ["correct", "partially_correct", "incorrect", "missing", "unclear"] },
          comment: { type: "string" },
          correction: { type: "string" },
          points_awarded: { type: "number" }
        },
        required: ["step_number", "status", "comment", "correction", "points_awarded"]
      }
    },
    suggested_solution: { type: "string" }
  },
  required: ["score", "max_score", "confidence", "overall_feedback", "strengths", "improvements", "criteria", "step_comments", "suggested_solution"]
} as const;

type RubricCriterion = { id?: string; name?: string; title?: string; description?: string; max_points?: number; points?: number; weight?: number };
function extractOutput(data: { output?: { content?: { type: string; text?: string }[] }[] }) {
  return data.output?.flatMap(item => item.content ?? []).find(item => item.type === "output_text")?.text ?? "";
}

export async function POST(request: NextRequest) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Mã lượt làm bài không hợp lệ." }, { status: 400 });
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "AI chưa được cấu hình trên máy chủ Render." }, { status: 503 });

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Vui lòng đăng nhập để chấm bài." }, { status: 401 });

  const { data: attempt, error: attemptError } = await supabase
    .from("practice_attempts")
    .select("id,user_id,question_id,status,answer_text,answer_latex,questions(business_code,original_statement,normalized_statement)")
    .eq("id", parsed.data.attemptId).eq("user_id", user.id).maybeSingle();

  if (attemptError || !attempt) return NextResponse.json({ error: "Không tìm thấy bài làm của tài khoản này." }, { status: 404 });
  if (attempt.status !== "submitted" && attempt.status !== "graded" && attempt.status !== "reviewed") {
    return NextResponse.json({ error: "Hãy nộp bài trước khi yêu cầu AI chấm điểm." }, { status: 409 });
  }
  if (!attempt.answer_text?.trim() && !attempt.answer_latex?.trim()) return NextResponse.json({ error: "Bài làm chưa có nội dung." }, { status: 400 });

  const { data: rubric, error: rubricError } = await supabase
    .from("question_rubrics")
    .select("id,version,max_score,criteria,reference_solution,accepted_approaches")
    .eq("question_id", attempt.question_id).eq("status", "PUBLISHED")
    .order("version", { ascending: false }).limit(1).maybeSingle();

  if (rubricError) return NextResponse.json({ error: "Không thể tải barem chấm điểm." }, { status: 503 });
  const hasPublishedRubric = !!rubric;
  const criteria = Array.isArray(rubric?.criteria) ? rubric.criteria as RubricCriterion[] : [];
  const normalizedCriteria = criteria.map((item, index) => ({
    id: String(item.id ?? "criterion_" + (index + 1)),
    name: String(item.name ?? item.title ?? "Ý " + (index + 1)),
    description: String(item.description ?? ""),
    max_points: Number(item.max_points ?? item.points ?? item.weight ?? 0)
  }));
  if (hasPublishedRubric && (!normalizedCriteria.length || normalizedCriteria.some(item => !Number.isFinite(item.max_points) || item.max_points <= 0))) {
    return NextResponse.json({ error: "Barem của bài chưa đúng cấu trúc (mỗi tiêu chí cần có id, tên và điểm tối đa)." }, { status: 409 });
  }
  const rubricMaxScore = hasPublishedRubric ? Number(rubric.max_score) : 10;
  const rubricTotal = normalizedCriteria.reduce((sum, item) => sum + item.max_points, 0);
  if (hasPublishedRubric && Math.abs(rubricTotal - rubricMaxScore) > 0.001) {
    return NextResponse.json({ error: "Tổng điểm các tiêu chí trong barem không khớp thang điểm của bài. Cần hiệu chỉnh barem trước khi chấm." }, { status: 409 });
  }

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count, error: countError } = await supabase.from("ai_usage_events")
    .select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  if (countError) return NextResponse.json({ error: "Không thể kiểm tra hạn mức AI." }, { status: 503 });
  if ((count ?? 0) >= 12) return NextResponse.json({ error: "Bạn đã sử dụng 12 lượt AI trong một phút. Vui lòng thử lại sau." }, { status: 429 });
  const { error: usageError } = await supabase.from("ai_usage_events").insert({ user_id: user.id, purpose: "grade" });
  if (usageError) return NextResponse.json({ error: "Không thể ghi nhận lượt sử dụng AI." }, { status: 503 });

  const question = Array.isArray(attempt.questions) ? attempt.questions[0] : attempt.questions;
  const statement = question?.normalized_statement || question?.original_statement || "";
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_GRADING_MODEL || process.env.OPENAI_MODEL || "gpt-6",
        input: [
          {
            role: "system",
            content: "Bạn là giám khảo chấm bài tự luận học sinh giỏi Toán lớp 9. Chấm nghiêm túc, công bằng theo đúng barem đã cung cấp. Chấp nhận mọi cách giải đúng về toán học, kể cả cách khác đáp án tham khảo. Không tự thêm tiêu chí hoặc điểm ngoài barem. Không trừ điểm lặp lại cho cùng một lỗi kéo theo; phân biệt lỗi sai bản chất, lỗi biến đổi, thiếu lập luận và lỗi trình bày. Chỉ ghi nhận bằng chứng cụ thể từ bài làm cho mỗi nhận xét. Nếu ảnh hưởng bởi cách viết hoặc dữ kiện không rõ, hạ độ tin cậy và đánh dấu unclear thay vì đoán. Tổng điểm phải bằng tổng điểm các tiêu chí; điểm từng tiêu chí nằm trong khoảng 0 đến điểm tối đa. Trả lời đúng JSON theo schema."
          },
          {
            role: "user",
            content: "ĐỀ BÀI:\n" + statement +
              "\\n\\nTHANG ĐIỂM: " + rubricMaxScore +
              (hasPublishedRubric
                ? "\\nBAREM ĐÃ ĐƯỢC DUYỆT (bắt buộc bám sát, không thêm tiêu chí):\\n" + JSON.stringify(normalizedCriteria)
                : "\\nCHƯA CÓ BAREM ĐƯỢC DUYỆT. Hãy tự xây dựng barem tham khảo cho bài này trên thang 10 điểm, chia 2-6 tiêu chí có tên rõ ràng, điểm tối đa cộng đúng 10. Đây là barem AI đề xuất, không phải barem chính thức.")
              + "\\n\\nCÁC HƯỚNG GIẢI ĐƯỢC CHẤP NHẬN:\\n" + JSON.stringify(rubric?.accepted_approaches ?? []) +
              "\\n\\nLỜI GIẢI THAM KHẢO:\\n" + (rubric?.reference_solution ?? "Không cung cấp") +"\n\nBÀI LÀM HỌC SINH:\n" + attempt.answer_text +
              (attempt.answer_latex ? "\n\nLATEX:\n" + attempt.answer_latex : "") +
              "\n\nHãy chấm từng tiêu chí, nhận xét theo từng bước học sinh đã viết, chỉ rõ bằng chứng, lỗi và cách sửa. Nếu không có bước nào tương ứng với một tiêu chí, cho 0 điểm tiêu chí đó và giải thích. Điểm tổng phải là tổng điểm tiêu chí."
          }
        ],
        text: { format: { type: "json_schema", name: "math_grading_result", strict: true, schema: outputSchema } }
      })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("[grade] OpenAI error", data);
      return NextResponse.json({ error: "Dịch vụ chấm AI gặp lỗi. Vui lòng thử lại sau." }, { status: 502 });
    }
    const outputText = extractOutput(data);
    if (!outputText) return NextResponse.json({ error: "AI chưa trả về kết quả chấm hợp lệ." }, { status: 502 });
    const grade = gradeSchema.parse(JSON.parse(outputText));

    const pointsById = new Map(normalizedCriteria.map(item => [item.id, item.max_points]));
    const invalidCriterion = grade.criteria.some(item =>
      item.points_awarded < 0 || item.points_awarded > item.max_points ||
      (hasPublishedRubric && (!pointsById.has(item.criterion_id) ||
        Math.abs(item.max_points - (pointsById.get(item.criterion_id) ?? -1)) > 0.001))
    );
    if (invalidCriterion || (hasPublishedRubric && grade.criteria.length !== normalizedCriteria.length) ||
      (!hasPublishedRubric && (grade.criteria.length < 2 || grade.criteria.length > 8 ||
        new Set(grade.criteria.map(item => item.criterion_id)).size !== grade.criteria.length ||
        Math.abs(grade.criteria.reduce((sum, item) => sum + item.max_points, 0) - 10) > 0.001))) {
      return NextResponse.json({ error: "Kết quả AI không khớp cấu trúc thang điểm. Chưa lưu điểm; vui lòng chấm lại hoặc nhờ giáo viên xem xét." }, { status: 502 });
    }
    const computedScore = grade.criteria.reduce((sum, item) => sum + item.points_awarded, 0);
    if (Math.abs(computedScore - grade.score) > 0.02 ||
      Math.abs(grade.max_score - rubricMaxScore) > 0.001 ||
      grade.confidence < 0 || grade.confidence > 1) {
      return NextResponse.json({ error: "Kết quả AI không vượt qua bước kiểm tra tổng điểm. Chưa lưu điểm." }, { status: 502 });
    }

    const storedCriteria = {
      rubric_id: rubric?.id ?? null,
      rubric_version: rubric?.version ?? null,
      rubric_source: hasPublishedRubric ? "PUBLISHED_TEACHER_RUBRIC" : "AI_GENERATED_PROVISIONAL",
      criteria: grade.criteria,
      step_comments: grade.step_comments,
      strengths: grade.strengths,
      improvements: grade.improvements,
      suggested_solution: grade.suggested_solution
    };
    const { data: saved, error: saveError } = await supabase.from("practice_feedback").insert({
      attempt_id: attempt.id,
      user_id: user.id,
      grading_type: "AI",
      status: "SUGGESTED",
      score: computedScore,
      max_score: rubricMaxScore,
      confidence: hasPublishedRubric ? grade.confidence : Math.min(grade.confidence, 0.65),
      feedback: grade.overall_feedback,
      criteria: storedCriteria
    }).select("id,score,max_score,confidence,feedback,criteria,status,created_at").single();

    if (saveError || !saved) {
      console.error("[grade] Could not save feedback", saveError);
      return NextResponse.json({ error: "Đã chấm xong nhưng chưa lưu được kết quả. Vui lòng thử lại." }, { status: 500 });
    }
    return NextResponse.json({ result: saved });
  } catch (error) {
    console.error("[grade] Grading failed", error);
    return NextResponse.json({ error: "Không thể hoàn tất chấm bài. Vui lòng thử lại hoặc nhờ giáo viên kiểm tra." }, { status: 502 });
  }
}
