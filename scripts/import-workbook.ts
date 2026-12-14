import * as XLSX from "xlsx";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const value = (flag:string) => { const i=args.indexOf(flag); return i>=0 ? args[i+1] : undefined; };
const file = value("--file");
const commit = args.includes("--commit");
if (!file) throw new Error("Thiếu --file <workbook.xlsx>. Mặc định chạy dry-run; dùng --commit sau khi kiểm tra.");
const workbook = XLSX.read(readFileSync(file), {type:"buffer",cellDates:true});
const expected = ["DeThi","BaiToan","BoDe","PhuongPhap","ChuyenDe","Nguon","NhatKy","DanhMuc"];
const missing = expected.filter(s=>!workbook.SheetNames.includes(s));
if (missing.length) throw new Error("Thiếu sheet: "+missing.join(", "));
const rows = (name:string) => XLSX.utils.sheet_to_json<Record<string,unknown>>(workbook.Sheets[name],{defval:null,raw:false});
const data = Object.fromEntries(expected.map(s=>[s,rows(s)]));
const errors:string[]=[];
const checkUnique = (sheet:string,key:string) => {
  const seen=new Set<string>();
  for (const [i,row] of data[sheet as keyof typeof data].entries()) {
    const code=String(row[key]??"").trim();
    if (!code) errors.push(`${sheet} dòng ${i+2}: thiếu ${key}`);
    else if(seen.has(code)) errors.push(`${sheet} dòng ${i+2}: trùng ${key}=${code}`);
    seen.add(code);
  }
};
checkUnique("DeThi","MaDe"); checkUnique("BaiToan","MaBai"); checkUnique("Nguon","MaNguon");
checkUnique("BoDe","MaBoDe"); checkUnique("PhuongPhap","MaPP"); checkUnique("ChuyenDe","MaCD");
const examCodes=new Set(data.DeThi.map(r=>String(r.MaDe)));
const sourceCodes=new Set(data.Nguon.map(r=>String(r.MaNguon)));
const methodCodes=new Set(data.PhuongPhap.map(r=>String(r.MaPP)));
const topicCodes=new Set(data.ChuyenDe.map(r=>String(r.MaCD)));
const setCodes=new Set(data.BoDe.map(r=>String(r.MaBoDe)));
data.BaiToan.forEach((r,i)=>{
  if(r.MaDeNguon && !examCodes.has(String(r.MaDeNguon))) errors.push(`BaiToan dòng ${i+2}: MaDeNguon không tồn tại: ${r.MaDeNguon}`);
  if(r.MaPP && !methodCodes.has(String(r.MaPP))) errors.push(`BaiToan dòng ${i+2}: MaPP không tồn tại: ${r.MaPP}`);
  if(r.MaCD && !topicCodes.has(String(r.MaCD))) errors.push(`BaiToan dòng ${i+2}: MaCD không tồn tại: ${r.MaCD}`);
  if(r.MaBoDe && !setCodes.has(String(r.MaBoDe))) errors.push(`BaiToan dòng ${i+2}: MaBoDe không tồn tại: ${r.MaBoDe}`);
});
data.DeThi.forEach((r,i)=>{if(r.MaNguon && !sourceCodes.has(String(r.MaNguon))) errors.push(`DeThi dòng ${i+2}: MaNguon không tồn tại: ${r.MaNguon}`);});
const counts=Object.fromEntries(expected.map(s=>[s,data[s as keyof typeof data].length]));
console.log(JSON.stringify({file,mode:commit?"COMMIT":"DRY_RUN",counts,total:Object.values(counts).reduce((a,b)=>a+b,0),errors:errors.slice(0,200),errorCount:errors.length},null,2));
if(errors.length) process.exit(1);
if(!commit) { console.log("Dry-run hợp lệ. Chưa ghi dữ liệu."); process.exit(0); }
const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key) throw new Error("Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.");
const db=createClient(url,key,{auth:{persistSession:false}});
const fail=(e:unknown)=>{if(e) throw e;};
const sourceRows=data.Nguon.map(r=>({business_code:r.MaNguon,name:r.TenNguon,source_type:r.LoaiNguon,organization:r.DonVi,url:r.URLGoc,scope:r.PhamVi,reliability:r.DoTinCay,checked_at:r.NgayKiemTra,notes:r.GhiChu,access_status:r.TrangThaiTruyCap}));
const examRows=data.DeThi.map(r=>({business_code:r.MaDe,title:r.TenKyThi,school_year:r.NamHoc,province:r.TinhThanh,exam_level:r.CapThi,organizer:r.DonViToChuc,subject:r.MonThi,duration:r.ThoiGianLamBai,score_scale:r.ThangDiem,exam_type:r.LoaiDe,verification_status:r.TrangThaiKiemTra,notes:r.GhiChu}));
const topicRows=data.ChuyenDe.map(r=>({business_code:r.MaCD,name:r.TenChuyenDe,domain:r.LinhVuc,scope:r.PhamViKienThuc,foundation:r.KienThucNen,problem_types:r.CacDangToan,learning_content:r.TaiLieuMarkdown,status:r.TrangThai,version:r.MaPhienBan}));
const methodRows=data.PhuongPhap.map(r=>({business_code:r.MaPP,name:r.TenPhuongPhap,domain:r.LinhVuc,recognition_signs:r.DauHieuNhanBiet,procedure:r.QuyTrinh,example:r.ViDuMinhHoa,common_errors:r.LoiThuongGap,status:r.TrangThai,idea:r.BanChatYTuong,conditions:r.DieuKienApDung,limitations:r.GioiHanApDung}));
const setRows=data.BoDe.map(r=>({business_code:r.MaBoDe,name:r.TenBoDe,domain:r.LinhVuc,statement:r.PhatBieu,conditions:r.DieuKienApDung,proof:r.ChungMinh,usage_idea:r.YTuongSuDung,example:r.ViDu,application_question_codes:String(r.BaiToanUngDung??"").split(";").map(x=>x.trim()).filter(Boolean),verification_status:r.TrangThaiKiemChung}));
const questionRows=data.BaiToan.map(r=>({business_code:r.MaBai,original_statement:r.DeBaiNguyenGoc,normalized_statement:r.DeBaiChuanHoa,question_number:r.CauSo,school_year:r.NamHoc,province:r.TinhThanh,topic:r.ChuDe,problem_type:r.DangToan,difficulty:r.DoKho,workbook_method:r.PhuongPhap,workbook_set:r.BoDe,verification_status:r.TrangThaiKiemChung,source_description:r.Nguon,notes:r.GhiChu,digitization_status:r.TrangThaiSoHoa,solution_document:r.TaiLieuLoiGiai}));
const upsert=async(table:string,records:Record<string,unknown>[])=>{for(let i=0;i<records.length;i+=100){const {error}=await db.from(table).upsert(records.slice(i,i+100),{onConflict:"business_code"});fail(error);}};
await upsert("sources",sourceRows);
await upsert("exams",examRows);
await upsert("topics",topicRows);
await upsert("methods",methodRows);
await upsert("question_sets",setRows);
await upsert("questions",questionRows);
console.log("Đã upsert các bảng lõi. Bước liên kết UUID và nhập nhật ký sẽ chạy ở phiên bản importer kế tiếp; chưa tự công bố bản ghi.");
