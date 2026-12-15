import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";

function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}

// These datasets are public and change infrequently. Cache them across requests
// so navigation does not repeat identical Supabase round trips.
export const getHomeStats = unstable_cache(
  async () => {
    const supabase = createPublicClient();
    const [{ count: questions }, { count: exams }, { count: topics }, { count: methodQuestions }] = await Promise.all([
      supabase.from("questions").select("*", { count: "exact", head: true }),
      supabase.from("exams").select("*", { count: "exact", head: true }),
      supabase.from("topics").select("*", { count: "exact", head: true }),
      supabase.from("questions").select("*", { count: "estimated", head: true }).not("workbook_method", "is", null),
    ]);
    return { questions, exams, topics, methodQuestions };
  },
  ["hsg-home-stats-v1"],
  { revalidate: 60, tags: ["hsg-public-data"] }
);

export const getQuestionFilterRows = unstable_cache(
  async () => {
    const { data, error } = await createPublicClient()
      .from("questions")
      .select("province,school_year,topic,problem_type")
      .range(0, 1999);
    if (error) throw new Error("Không thể tải danh mục lọc bài toán.");
    return data ?? [];
  },
  ["hsg-question-filter-options-v1"],
  { revalidate: 300, tags: ["hsg-public-data"] }
);

export const getExamFilterRows = unstable_cache(
  async () => {
    const { data, error } = await createPublicClient()
      .from("exams")
      .select("province,school_year,exam_level,exam_type,verification_status")
      .range(0, 1999);
    if (error) throw new Error("Không thể tải danh mục lọc đề thi.");
    return data ?? [];
  },
  ["hsg-exam-filter-options-v1"],
  { revalidate: 300, tags: ["hsg-public-data"] }
);

export const getTopicRows = unstable_cache(
  async () => {
    const { data, error } = await createPublicClient()
      .from("topics")
      .select("id,business_code,name,domain,scope,foundation,problem_types,learning_content,status,version,publication_status,raw_data")
      .order("domain", { ascending: true })
      .order("business_code", { ascending: true });
    if (error) throw new Error("Không thể tải dữ liệu chuyên đề.");
    return data ?? [];
  },
  ["hsg-topic-rows-v1"],
  { revalidate: 300, tags: ["hsg-public-data"] }
);

export const getMethodRows = unstable_cache(
  async () => {
    const { data, error } = await createPublicClient()
      .from("questions")
      .select("workbook_method,workbook_set")
      .not("workbook_method", "is", null)
      .range(0, 1999);
    if (error) throw new Error("Không thể tải danh mục phương pháp giải.");
    return data ?? [];
  },
  ["hsg-method-rows-v1"],
  { revalidate: 300, tags: ["hsg-public-data"] }
);
