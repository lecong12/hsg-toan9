"use client";
import { useEffect,useRef,useState } from "react";
import Link from "next/link";
import MathText from "@/components/math-text";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
type Props={questionId:string;questionCode:string;statement:string};
export default function SolveWorkbench({questionId,questionCode,statement}:Props){
 const [answer,setAnswer]=useState("");const [userReady,setUserReady]=useState(false);const [signedIn,setSignedIn]=useState(false);
 const [attemptId,setAttemptId]=useState<string|null>(null);const [submitted,setSubmitted]=useState(false);const [saving,setSaving]=useState(false);
 const [savedAt,setSavedAt]=useState("");const [message,setMessage]=useState("");const [aiOutput,setAiOutput]=useState("");const [aiBusy,setAiBusy]=useState(false);
 const editorRef=useRef<HTMLTextAreaElement>(null);const livePreviewRef=useRef<HTMLDivElement>(null);const draftKey="hsg-practice-draft-"+questionId;
 useEffect(()=>{
  try{const draft=localStorage.getItem(draftKey);if(draft){const restored=JSON.parse(draft).answer??"";Promise.resolve().then(()=>setAnswer(restored));}}catch{}
  let active=true;createSupabaseBrowserClient().auth.getUser().then(({data})=>{if(active){setSignedIn(!!data.user);setUserReady(true);}});
  return()=>{active=false;};
 },[draftKey]);
 useEffect(()=>{try{localStorage.setItem(draftKey,JSON.stringify({answer,updatedAt:new Date().toISOString()}));}catch{console.warn("Không thể lưu bản nháp cục bộ trên thiết bị này.");}},[answer,draftKey]);
 useEffect(()=>{
  if(!signedIn||!attemptId||submitted)return;
  const timer=window.setTimeout(async()=>{
   setSaving(true);
   try{const response=await fetch("/api/practice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save",attemptId,answerText:answer,answerLatex:""})});
    const data=await response.json();if(response.ok)setSavedAt(data.savedAt??new Date().toISOString());else setMessage(data.error??"Chưa đồng bộ được bản nháp.");
   }catch{setMessage("Mất kết nối. Bản nháp vẫn được lưu trên thiết bị.");}finally{setSaving(false);}
  },1400);
  return()=>window.clearTimeout(timer);
 },[answer,attemptId,signedIn,submitted]);
 function insertText(token:string){
  const editor=editorRef.current;if(!editor||submitted)return;const start=editor.selectionStart,end=editor.selectionEnd;
  setAnswer(answer.slice(0,start)+token+answer.slice(end));requestAnimationFrame(()=>{editor.focus();editor.setSelectionRange(start+token.length,start+token.length);});
 }
 async function ensureAttempt(){
  if(attemptId)return attemptId;
  const response=await fetch("/api/practice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"start",questionId})});
  const data=await response.json();if(!response.ok)throw new Error(data.error??"Không thể bắt đầu lượt làm bài.");
  setAttemptId(data.attemptId);return data.attemptId as string;
 }
 async function saveToAccount(){
  if(!signedIn){window.location.assign("/auth?next="+encodeURIComponent("/solve/"+questionId));return;}
  setSaving(true);setMessage("");
  try{const id=await ensureAttempt();const response=await fetch("/api/practice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save",attemptId:id,answerText:answer,answerLatex:""})});
   const data=await response.json();if(!response.ok)throw new Error(data.error??"Không thể lưu bài.");setSavedAt(data.savedAt??new Date().toISOString());setMessage("Đã lưu bài làm vào tài khoản.");
  }catch(error){setMessage(error instanceof Error?error.message:"Không thể lưu bài.");}finally{setSaving(false);}
 }
 async function submitAnswer(){
  if(!answer.trim()){setMessage("Hãy nhập lời giải trước khi nộp.");return;}
  if(!signedIn){window.location.assign("/auth?next="+encodeURIComponent("/solve/"+questionId));return;}
  if(!window.confirm("Nộp bài? Sau khi nộp, lời giải này sẽ được khóa và không thể chỉnh sửa."))return;
  setSaving(true);setMessage("");
  try{const id=await ensureAttempt();const response=await fetch("/api/practice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"submit",attemptId:id,answerText:answer,answerLatex:""})});
   const data=await response.json();if(!response.ok)throw new Error(data.error??"Không thể nộp bài.");setSubmitted(true);localStorage.removeItem(draftKey);setMessage("Đã nộp bài thành công. Bài làm đã được lưu vào lịch sử luyện tập.");
  }catch(error){setMessage(error instanceof Error?error.message:"Không thể nộp bài.");}finally{setSaving(false);}
 }
 async function askAI(mode:"hint"|"review"|"solution"){
  if(!signedIn){window.location.assign("/auth?next="+encodeURIComponent("/solve/"+questionId));return;}
  setAiBusy(true);setAiOutput("");setMessage("");
  const prompts={hint:"Hãy đưa ra gợi ý đầu tiên để tôi tự giải. Không trình bày toàn bộ lời giải. Chia gợi ý thành các nấc.",review:"Hãy kiểm tra lời giải của tôi theo từng bước. Chỉ ra điểm đúng, sai, thiếu căn cứ và gợi ý cách sửa. Không tự đưa ra điểm chính thức.",solution:"Hãy trình bày lời giải chi tiết, chặt chẽ, ưu tiên kiến thức THCS và nêu rõ bổ đề hoặc định lý được sử dụng."};
  try{const response=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({purpose:mode,prompt:prompts[mode],context:"Mã bài: "+questionCode+"\nĐề bài:\n"+statement+"\n\nLời giải học sinh:\n"+(answer||"Chưa có lời giải.")})});
   const data=await response.json();if(!response.ok)throw new Error(data.error??"Không thể sử dụng trợ lý AI.");setAiOutput(data.output);
  }catch(error){setAiOutput(error instanceof Error?error.message:"Có lỗi khi gọi AI.");}finally{setAiBusy(false);}
 }
 return <section className="solve-workspace">
  <div className="solve-workspace-head"><div><span className="result-code">{questionCode}</span><span className="solve-local-label">Luyện tập cá nhân</span></div><span className="solve-save-state">{submitted?"Đã nộp":saving?"Đang lưu…":savedAt?"Đã đồng bộ":"Bản nháp trên thiết bị"}</span></div>
  <div className="solve-grid">
   <section className="solve-question-panel"><h2>Đề bài</h2><div className="solve-question-content"><MathText content={statement}/></div><div className="solve-question-hint">Đọc kỹ giả thiết, xác định điều phải chứng minh hoặc tìm giá trị cần xác định trước khi triển khai lời giải.</div></section>
   <section className="solve-editor-panel">
    <div className="solve-editor-title"><h2>Lời giải của em</h2><span>{answer.length.toLocaleString("vi-VN")} ký tự</span></div>
    <div className="math-toolbar" aria-label="Chèn ký hiệu toán học">
     <button type="button" onClick={()=>insertText("\\(  \\)")} title="Công thức trong dòng">x</button>
     <button type="button" onClick={()=>insertText("\\[\n  \\]")} title="Công thức riêng dòng">∑</button>
     <button type="button" onClick={()=>insertText("\\frac{a}{b}")} title="Phân số">a/b</button>
     <button type="button" onClick={()=>insertText("\\sqrt{x}")} title="Căn bậc hai">√</button>
     <button type="button" onClick={()=>insertText("\\leq ")} title="Nhỏ hơn hoặc bằng">≤</button>
     <button type="button" onClick={()=>insertText("\\Rightarrow ")} title="Suy ra">⇒</button>
    </div>
    <div className="solve-live-editor">
     <div ref={livePreviewRef} className="solve-live-preview" aria-hidden="true">{answer ? <MathText content={answer}/> : <span className="solve-live-placeholder">{"Trình bày lời giải theo từng bước…\\n\\nCó thể nhập công thức LaTeX, ví dụ: \\\\(x^2-5x+6=0\\\\)."}</span>}</div>
     <textarea ref={editorRef} className="solve-textarea solve-textarea-overlay" value={answer} onChange={e=>setAnswer(e.target.value)} onScroll={e=>{if(livePreviewRef.current)livePreviewRef.current.scrollTop=e.currentTarget.scrollTop;}} disabled={submitted} placeholder="" spellCheck={false} aria-label="Nhập lời giải; công thức được hiển thị trực tiếp"/>
    </div>
    <div className="solve-preview"><div className="solve-preview-title">Xem trước lời giải</div>{answer.trim()?<MathText content={answer}/>:<span className="muted">Công thức và nội dung sẽ hiển thị tại đây.</span>}</div>
    <div className="solve-actions"><button type="button" className="solve-secondary" onClick={saveToAccount} disabled={saving||submitted}>{saving?"Đang lưu…":"Lưu bài"}</button><button type="button" className="button-primary" onClick={submitAnswer} disabled={saving||submitted}>{submitted?"Đã nộp bài":"Nộp bài"}</button></div>
    {!userReady?<p className="solve-auth-note">Đang kiểm tra tài khoản…</p>:!signedIn?<p className="solve-auth-note">Đang làm ở chế độ khách. <Link href={"/auth?next="+encodeURIComponent("/solve/"+questionId)}>Đăng nhập</Link> để đồng bộ, sử dụng AI và nộp bài.</p>:null}
    {message&&<p className="solve-message" role="status">{message}</p>}
   </section>
  </div>
  <section className="solve-ai-panel"><div className="solve-ai-heading"><div><h2>Trợ lý AI Toán 9</h2><p>AI hỗ trợ tư duy và kiểm tra, không thay thế đánh giá chính thức của giáo viên.</p></div><span className="ai-mark">AI</span></div>
   <div className="solve-ai-actions"><button type="button" onClick={()=>askAI("hint")} disabled={aiBusy||submitted}>Gợi ý từng bước</button><button type="button" onClick={()=>askAI("review")} disabled={aiBusy||submitted}>Kiểm tra lời giải</button><button type="button" onClick={()=>askAI("solution")} disabled={aiBusy||submitted}>Lời giải chi tiết</button></div>
   {aiBusy&&<p className="solve-ai-loading">Trợ lý đang phân tích bài toán…</p>}{aiOutput&&<div className="solve-ai-output"><MathText content={aiOutput}/></div>}
   {submitted&&<p className="solve-auth-note">Bài đã nộp. Trợ lý AI đã khóa trong lượt làm này để bảo đảm tính toàn vẹn của bài nộp.</p>}
  </section>
 </section>;
}
