import { createSupabaseServerClient } from "@/lib/supabase/server";
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const supabase = await createSupabaseServerClient();
  let results: { id:string; business_code:string; normalized_statement:string|null; topic:string|null; difficulty:string|null }[] = [];
  if (q.trim()) {
    const { data } = await supabase.from("questions").select("id,business_code,normalized_statement,topic,difficulty")
      .eq("publication_status","PUBLISHED").or(`business_code.ilike.%${q}%,normalized_statement.ilike.%${q}%`).limit(50);
    results = data ?? [];
  }
  return <main><h1>Tra cứu bài toán</h1><form><input name="q" defaultValue={q} placeholder="Mã bài hoặc nội dung bài toán" style={{padding:12,width:"min(650px,100%)"}}/><button style={{padding:12}}>Tìm kiếm</button></form>
    {q && <p>{results.length} kết quả</p>}
    {results.map(x=><article key={x.id} style={{background:"white",padding:18,marginTop:12,borderRadius:8}}><strong>{x.business_code}</strong><p>{x.normalized_statement}</p><small>{x.topic ?? "Chưa phân loại"} · {x.difficulty ?? "Chưa đánh giá"}</small></article>)}
  </main>;
}
