import * as XLSX from "xlsx";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

type Row = Record<string, unknown>;
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const value = (name: string) => { const i=args.indexOf(name); return i>=0 ? args[i+1] : undefined; };
const file=value("--file");
if(!file) throw new Error("Thiếu --file <workbook.xlsx>.");
const commit=flag("--commit");
const wb=XLSX.read(readFileSync(file),{type:"buffer",cellDates:true});
// Chỉ các sheet nghiệp vụ dưới đây được nhập vào Supabase.
// RaSoat, RaSoatChiTiet và CanDoiChieuCauTruc chỉ phục vụ kiểm tra Workbook.
// DoiChieuGopCau chỉ được đọc làm bảng ánh xạ mã câu cũ – mới, tuyệt đối không nhập thành bảng dữ liệu.
const sheets=["DeThi","BaiToan","BoDe","PhuongPhap","ChuyenDe","Nguon","NhatKy","DanhMuc"];
if(!wb.SheetNames.includes("DoiChieuGopCau")) throw new Error("Thiếu sheet hỗ trợ DoiChieuGopCau để đối chiếu mã bài cũ – mới.");
const missing=sheets.filter(s=>!wb.SheetNames.includes(s));
if(missing.length) throw new Error("Thiếu sheet: "+missing.join(", "));
const rows=(s:string):Row[]=>XLSX.utils.sheet_to_json<Row>(wb.Sheets[s],{defval:null,raw:false});
const data=Object.fromEntries(sheets.map(s=>[s,rows(s)])) as Record<string,Row[]>;
const str=(v:unknown):string|null=>v===null||v===undefined||String(v).trim()===""?null:String(v).trim();
const dateOnly=(v:unknown):string|null=>{const value=str(v);if(!value)return null;const dmy=value.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);if(dmy)return `${dmy[3]}-${dmy[2].padStart(2,"0")}-${dmy[1].padStart(2,"0")}`;const iso=value.match(/^(\d{4}-\d{2}-\d{2})/);return iso?iso[1]:value;};
const split=(v:unknown)=>[...new Set(String(v??"").split(/[;；,，|｜]/).map(x=>x.trim()).filter(Boolean))];
const directPdfUrl=(row:Row):string|null=>{
  const candidates=[str(row.NguonURL),str(row.GhiChu)].filter(Boolean) as string[];
  for(const candidate of candidates){
    const matches=candidate.match(/https?:\/\/[^\s"'<>|]+/g)??[];
    for(const raw of matches){
      const clean=raw.replace(/[),.;]+$/,"");
      if(/\.pdf(?:[?#][^\s]*)?$/i.test(clean))return clean;
    }
  }
  return null;
};
const errors:string[]=[];
const unique=(sheet:string,key:string)=>{const seen=new Set<string>();data[sheet].forEach((r,i)=>{const k=str(r[key]);if(!k)errors.push(`${sheet} dòng ${i+2}: thiếu ${key}`);else if(seen.has(k))errors.push(`${sheet} dòng ${i+2}: trùng ${key}=${k}`);else seen.add(k);});};
for(const [s,k] of [["DeThi","MaDe"],["BaiToan","MaBai"],["BoDe","MaBoDe"],["PhuongPhap","MaPP"],["ChuyenDe","MaCD"],["Nguon","MaNguon"]] as const) unique(s,k);
const codes=(s:string,k:string)=>new Set(data[s].map(r=>str(r[k])).filter(Boolean) as string[]);
const exam=codes("DeThi","MaDe"),src=codes("Nguon","MaNguon"),method=codes("PhuongPhap","MaPP"),topic=codes("ChuyenDe","MaCD"),set=codes("BoDe","MaBoDe");
data.BaiToan.forEach((r,i)=>{for(const [f,valid] of [["MaDeNguon",exam]] as const){const v=str(r[f]);if(v&&!valid.has(v))errors.push(`BaiToan dòng ${i+2}: ${f} không tồn tại: ${v}`);}for(const [f,valid] of [["MaPP",method],["MaCD",topic],["MaBoDe",set]] as const){for(const code of split(r[f]))if(!valid.has(code))errors.push(`BaiToan dòng ${i+2}: ${f} không tồn tại: ${code}`);}});
data.DeThi.forEach((r,i)=>{const v=str(r.MaNguon);if(v&&!src.has(v))errors.push(`DeThi dòng ${i+2}: MaNguon không tồn tại: ${v}`);});

const mergeRows=rows("DoiChieuGopCau");
const oldToNew=new Map<string,string>();
mergeRows.forEach((r,i)=>{
  const oldCode=str(r.MaBaiCu),newCode=str(r.MaBaiGiuLai);
  if(!oldCode||!newCode){errors.push(`DoiChieuGopCau dòng ${i+2}: thiếu MaBaiCu hoặc MaBaiGiuLai`);return;}
  const previous=oldToNew.get(oldCode);
  if(previous&&previous!==newCode)errors.push(`DoiChieuGopCau dòng ${i+2}: mã ${oldCode} ánh xạ không thống nhất (${previous}/${newCode})`);
  else oldToNew.set(oldCode,newCode);
});
const retainedQuestionCodes=codes("BaiToan","MaBai");
for(const [oldCode,newCode] of oldToNew){
  if(!retainedQuestionCodes.has(newCode))errors.push(`DoiChieuGopCau: mã giữ lại không có trong BaiToan: ${oldCode} -> ${newCode}`);
}

const questionCodes=codes("BaiToan","MaBai");
data.BoDe.forEach((r,i)=>{for(const code of split(r.BaiToanUngDung)){if(!questionCodes.has(code))errors.push(`BoDe dòng ${i+2}: BaiToanUngDung không tồn tại: ${code}`);}});
data.PhuongPhap.forEach((r,i)=>{for(const code of split(r.MaChuyenDeLienQuan)){if(!topic.has(code))errors.push(`PhuongPhap dòng ${i+2}: MaChuyenDeLienQuan không tồn tại: ${code}`);}});
data.ChuyenDe.forEach((r,i)=>{for(const code of split(r.PhuongPhapTrongTam)){if(!method.has(code))errors.push(`ChuyenDe dòng ${i+2}: PhuongPhapTrongTam không tồn tại: ${code}`);}});
data.ChuyenDe.forEach((r,i)=>{for(const code of split(r.BoDeCanThiet)){if(!set.has(code))errors.push(`ChuyenDe dòng ${i+2}: BoDeCanThiet không tồn tại: ${code}`);}});

const counts=Object.fromEntries(sheets.map(s=>[s,data[s].length]));
console.log(JSON.stringify({mode:commit?"COMMIT":"DRY_RUN",counts,total:Object.values(counts).reduce((a,b)=>a+b,0),errors:errors.slice(0,100),errorCount:errors.length},null,2));
if(errors.length)process.exit(1);
if(!commit){console.log("Dry-run hợp lệ; chưa ghi dữ liệu.");process.exit(0);}
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key)throw new Error("Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.");
const db=createClient(url,key,{auth:{persistSession:false}});
type IdRow = { id: string; business_code: string };
const must=async<T>(p:PromiseLike<{data:T|null,error:unknown}>)=>{const {data,error}=await p;if(error)throw error;return data;};
const upsert=async(table:string,records:Row[],conflict="business_code")=>{for(let i=0;i<records.length;i+=100)await must(db.from(table).upsert(records.slice(i,i+100),{onConflict:conflict}));};
async function importWorkbook() {
const job=await must<{id:string}>(db.from("import_jobs").insert({filename:file,status:"VALIDATING",row_counts:counts}).select("id").single());
if(!job)throw new Error("Không tạo được import job.");
try {
const sourceRows=data.Nguon.map(r=>({business_code:str(r.MaNguon),name:str(r.TenNguon)??String(r.MaNguon),source_type:str(r.LoaiNguon),organization:str(r.DonVi),url:str(r.URLGoc),scope:str(r.PhamVi),reliability:str(r.DoTinCay),checked_at:dateOnly(r.NgayKiemTra),notes:str(r.GhiChu),access_status:str(r.TrangThaiTruyCap),raw_data:r}));
await upsert("sources",sourceRows);
const sourceIds=new Map((await must(db.from("sources").select("id,business_code"))??[]).map((r:IdRow)=>[r.business_code,r.id]));
const docs=data.DeThi.map(r=>({business_code:`DOC-${r.MaDe}`,source_id:sourceIds.get(str(r.MaNguon)??"")??null,title:str(r.TenKyThi)??String(r.MaDe),original_filename:str(r.TenTepGoc),file_url:directPdfUrl(r),page_count:Number(r.SoTrang)||null,collected_at:dateOnly(r.NgayThuThap),verification_status:str(r.TrangThaiKiemTra),notes:str(r.GhiChu),raw_data:r}));
await upsert("documents",docs);
const docIds=new Map((await must(db.from("documents").select("id,business_code"))??[]).map((r:IdRow)=>[r.business_code,r.id]));
const examRows=data.DeThi.map(r=>({business_code:str(r.MaDe),title:str(r.TenKyThi)??String(r.MaDe),school_year:str(r.NamHoc),province:str(r.TinhThanh),exam_level:str(r.CapThi),organizer:str(r.DonViToChuc),subject:str(r.MonThi),duration:str(r.ThoiGianLamBai),score_scale:str(r.ThangDiem),exam_type:str(r.LoaiDe),source_id:sourceIds.get(str(r.MaNguon)??"")??null,document_id:docIds.get(`DOC-${r.MaDe}`)??null,collected_at:dateOnly(r.NgayThuThap),verification_status:str(r.TrangThaiKiemTra),notes:str(r.GhiChu),raw_data:r}));
await upsert("exams",examRows);
const examIds=new Map((await must(db.from("exams").select("id,business_code"))??[]).map((r:IdRow)=>[r.business_code,r.id]));
const topicRows=data.ChuyenDe.map(r=>({business_code:str(r.MaCD),name:str(r.TenChuyenDe)??String(r.MaCD),domain:str(r.LinhVuc),scope:str(r.PhamViKienThuc),foundation:str(r.KienThucNen),problem_types:str(r.CacDangToan),learning_content:str(r.TaiLieuMarkdown),status:str(r.TrangThai),version:str(r.MaPhienBan),raw_data:r}));
await upsert("topics",topicRows);
const topicIds=new Map((await must(db.from("topics").select("id,business_code"))??[]).map((r:IdRow)=>[r.business_code,r.id]));
const methodRows=data.PhuongPhap.map(r=>({business_code:str(r.MaPP),name:str(r.TenPhuongPhap)??String(r.MaPP),domain:str(r.LinhVuc),recognition_signs:str(r.DauHieuNhanBiet),procedure:str(r.QuyTrinh),example:str(r.ViDuMinhHoa),common_errors:str(r.LoiThuongGap),status:str(r.TrangThai),idea:str(r.BanChatYTuong),conditions:str(r.DieuKienApDung),limitations:str(r.GioiHanApDung),raw_data:r}));
await upsert("methods",methodRows);
const methodIds=new Map((await must(db.from("methods").select("id,business_code"))??[]).map((r:IdRow)=>[r.business_code,r.id]));
const setRows=data.BoDe.map(r=>({business_code:str(r.MaBoDe),name:str(r.TenBoDe)??String(r.MaBoDe),domain:str(r.LinhVuc),statement:str(r.PhatBieu),conditions:str(r.DieuKienApDung),proof:str(r.ChungMinh),usage_idea:str(r.YTuongSuDung),example:str(r.ViDu),application_question_codes:split(r.BaiToanUngDung),verification_status:str(r.TrangThaiKiemChung),raw_data:r}));
await upsert("question_sets",setRows);
const setIds=new Map((await must(db.from("question_sets").select("id,business_code"))??[]).map((r:IdRow)=>[r.business_code,r.id]));
const questionRows=data.BaiToan.map(r=>({business_code:str(r.MaBai),original_statement:str(r.DeBaiNguyenGoc)??"",normalized_statement:str(r.DeBaiChuanHoa),source_exam_id:examIds.get(str(r.MaDeNguon)??"")??null,question_number:str(r.CauSo),school_year:str(r.NamHoc),province:str(r.TinhThanh),topic:str(r.ChuDe),problem_type:str(r.DangToan),difficulty:str(r.DoKho),workbook_method:str(r.PhuongPhap),workbook_set:str(r.BoDe),verification_status:str(r.TrangThaiKiemChung),source_description:str(r.Nguon),notes:str(r.GhiChu),digitization_status:str(r.TrangThaiSoHoa),solution_document:str(r.TaiLieuLoiGiai),raw_data:r}));
await upsert("questions",questionRows);
const questionIds=new Map((await must(db.from("questions").select("id,business_code"))??[]).map((r:IdRow)=>[r.business_code,r.id]));

// Chuyển dữ liệu phụ thuộc từ mã câu cũ sang mã câu giữ lại.
// Không xóa bản ghi questions cũ; chỉ chuyển FK sau khi liên kết đích đã được upsert thành công.
async function moveQuestionLinks(table:string,oldId:string,newId:string,parentKey:string,conflict:string){
  const oldRows=(await must(db.from(table).select("*").eq("question_id",oldId))??[]) as Row[];
  if(!oldRows.length)return 0;
  const targetRows=(await must(db.from(table).select("*").eq("question_id",newId))??[]) as Row[];
  const targetByParent=new Map(targetRows.map(r=>[String(r[parentKey]),r]));
  const payload=oldRows.map(r=>{
    const existing=targetByParent.get(String(r[parentKey]));
    const next:Row={...r,question_id:newId};
    if("position" in r && existing && existing.position!==null && existing.position!==undefined)next.position=existing.position;
    return next;
  });
  for(let i=0;i<payload.length;i+=100)await must(db.from(table).upsert(payload.slice(i,i+100),{onConflict:conflict}));
  await must(db.from(table).delete().eq("question_id",oldId));
  return oldRows.length;
}
let remappedOldQuestionCount=0;
let remappedSolutionCount=0;
const remapSummary={solutions:0,exam_questions:0,question_topics:0,question_methods:0,question_set_questions:0};
for(const [oldCode,newCode] of oldToNew){
  if(oldCode===newCode)continue;
  const oldId=questionIds.get(oldCode),newId=questionIds.get(newCode);
  if(!newId)throw new Error(`Không tìm thấy mã bài đích trong Supabase sau upsert: ${oldCode} -> ${newCode}`);
  if(!oldId)continue; // Mã cũ chưa từng được nhập; không có dữ liệu lịch sử cần chuyển.
  remappedOldQuestionCount++;
  const {count:solutionCount,error:solutionCountError}=await db.from("solutions").select("id",{count:"exact",head:true}).eq("question_id",oldId);
  if(solutionCountError)throw solutionCountError;
  const solutionUpdate=await db.from("solutions").update({question_id:newId}).eq("question_id",oldId);
  if(solutionUpdate.error)throw solutionUpdate.error;
  remapSummary.solutions+=solutionCount??0;
  remapSummary.exam_questions+=await moveQuestionLinks("exam_questions",oldId,newId,"exam_id","exam_id,question_id");
  remapSummary.question_topics+=await moveQuestionLinks("question_topics",oldId,newId,"topic_id","question_id,topic_id");
  remapSummary.question_methods+=await moveQuestionLinks("question_methods",oldId,newId,"method_id","question_id,method_id");
  remapSummary.question_set_questions+=await moveQuestionLinks("question_set_questions",oldId,newId,"question_set_id","question_set_id,question_id");
}
remappedSolutionCount=remapSummary.solutions;

// Giữ nguyên các liên kết hiện có; chỉ upsert các liên kết đã chuẩn hóa để tránh mất dữ liệu nếu import lỗi giữa chừng.
const solutionRows=data.BaiToan.filter(r=>str(r.LoiGiai)).map(r=>({question_id:questionIds.get(str(r.MaBai)??""),origin:"WORKBOOK",content:str(r.LoiGiai),verification_status:str(r.TrangThaiKiemChung),source_description:str(r.Nguon),is_preferred:true})).filter(r=>r.question_id);
for(let i=0;i<solutionRows.length;i+=100)await must(db.from("solutions").upsert(solutionRows.slice(i,i+100),{onConflict:"question_id,origin,content"}));
const linkRows=(table:string,records:Row[],conflict:string)=>upsert(table,records,conflict);
await linkRows("exam_questions",data.BaiToan.filter(r=>examIds.has(str(r.MaDeNguon)??"")).map(r=>({exam_id:examIds.get(str(r.MaDeNguon)??""),question_id:questionIds.get(str(r.MaBai)??""),position:null})).filter(r=>r.question_id),"exam_id,question_id");
const questionTopicLinks=data.BaiToan.flatMap(r=>split(r.MaCD).map(code=>({question_id:questionIds.get(str(r.MaBai)??""),topic_id:topicIds.get(code)}))).filter(r=>r.question_id&&r.topic_id);
for(let i=0;i<questionTopicLinks.length;i+=100)await must(db.from("question_topics").upsert(questionTopicLinks.slice(i,i+100),{onConflict:"question_id,topic_id"}));
const questionMethodLinks=data.BaiToan.flatMap(r=>split(r.MaPP).map(code=>({question_id:questionIds.get(str(r.MaBai)??""),method_id:methodIds.get(code)}))).filter(r=>r.question_id&&r.method_id);
for(let i=0;i<questionMethodLinks.length;i+=100)await must(db.from("question_methods").upsert(questionMethodLinks.slice(i,i+100),{onConflict:"question_id,method_id"}));
const setLinks=[...data.BoDe.flatMap(r=>split(r.BaiToanUngDung).map(code=>({question_set_id:setIds.get(str(r.MaBoDe)??""),question_id:questionIds.get(code)}))),...data.BaiToan.flatMap(r=>split(r.MaBoDe).map(code=>({question_set_id:setIds.get(code),question_id:questionIds.get(str(r.MaBai)??"")})))].filter((r,i,all)=>r.question_set_id&&r.question_id&&all.findIndex(x=>x.question_set_id===r.question_set_id&&x.question_id===r.question_id)===i);
for(let i=0;i<setLinks.length;i+=100)await must(db.from("question_set_questions").upsert(setLinks.slice(i,i+100),{onConflict:"question_set_id,question_id"}));
const methodTopicLinks=[...data.PhuongPhap.flatMap(r=>split(r.MaChuyenDeLienQuan).map(code=>({method_id:methodIds.get(str(r.MaPP)??""),topic_id:topicIds.get(code)}))),...data.ChuyenDe.flatMap(r=>split(r.PhuongPhapTrongTam).map(code=>({method_id:methodIds.get(code),topic_id:topicIds.get(str(r.MaCD)??"")})))].filter(r=>r.method_id&&r.topic_id);
for(let i=0;i<methodTopicLinks.length;i+=100)await must(db.from("method_topics").upsert(methodTopicLinks.slice(i,i+100),{onConflict:"method_id,topic_id"}));
await must(db.from("dictionary_values").upsert(data.DanhMuc.map(r=>({category_type:str(r.LoaiDanhMuc),value:str(r.GiaTri),description:str(r.MoTa),raw_data:r})),{onConflict:"category_type,value"}));
await must(db.from("workbook_logs").upsert(data.NhatKy.map((r,i)=>({row_key:`${str(r.MaLog)??"LOG"}-${i+2}`,business_code:str(r.MaLog),changed_on:dateOnly(r.NgayCapNhat),category:str(r.HangMuc),action:str(r.HanhDong),before_count:Number(r.SoBanGhiTruoc)||null,after_count:Number(r.SoBanGhiSau)||null,actor:str(r.NguoiThucHien),notes:str(r.GhiChu),related_file:str(r.TepLienQuan),post_check:str(r.KiemTraSauCapNhat),remaining_items:str(r.TonTaiConLai),raw_data:r})),{onConflict:"row_key"}));
const logRows=sheets.flatMap(sheet=>data[sheet].map((r,i)=>({job_id:job.id,sheet_name:sheet,business_code:str(r.MaBai??r.MaDe??r.MaBoDe??r.MaPP??r.MaCD??r.MaNguon??r.MaLog),row_number:i+2,outcome:"IMPORTED"})));
for(let i=0;i<logRows.length;i+=200)await must(db.from("import_records").insert(logRows.slice(i,i+200)));
await must(db.from("import_jobs").update({status:"IMPORTED",finished_at:new Date().toISOString()}).eq("id",job.id));
const count=async(table:string)=>{const {count,error}=await db.from(table).select("*",{count:"exact",head:true});if(error)throw error;return count??0;};
const actual={sources:await count("sources"),documents:await count("documents"),exams:await count("exams"),topics:await count("topics"),methods:await count("methods"),question_sets:await count("question_sets"),questions:await count("questions"),solutions:await count("solutions"),workbook_logs:await count("workbook_logs"),dictionary_values:await count("dictionary_values")};
console.log(JSON.stringify({status:"IMPORTED",workbookCounts:counts,expectedSolutions:solutionRows.length,expectedQuestions:data.BaiToan.length,mergeMapRows:mergeRows.length,nonSelfMappings:[...oldToNew].filter(([a,b])=>a!==b).length,remappedOldQuestionCount,remappedSolutionCount,remapSummary,actualCounts:actual,importJobId:job.id},null,2));
} catch (error) {
  const message = error instanceof Error ? error.message : JSON.stringify(error) ?? String(error);
  try {
    await db.from("import_jobs").update({
      status: "FAILED",
      error_report: [{ message }],
      finished_at: new Date().toISOString(),
    }).eq("id", job.id);
  } catch (statusError) {
    console.error("Không cập nhật được trạng thái import job:", statusError);
  }
  throw error;
}

}

importWorkbook().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
