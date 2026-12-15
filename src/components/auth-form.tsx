"use client";
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
function safeNext(value: string | null) { return value && value.startsWith("/") && !value.startsWith("//") ? value : "/practice"; }
function getPublicOrigin() {
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredOrigin) {
    try {
      const parsed = new URL(configuredOrigin);
      if (!["localhost", "127.0.0.1", "0.0.0.0"].includes(parsed.hostname)) return parsed.origin;
    } catch {
      // Ignore invalid configuration and use the production fallback.
    }
  }
  return process.env.NODE_ENV === "production" ? "https://hsg-toan9.onrender.com" : window.location.origin;
}
const oauthMessages: Record<string, string> = { missing_code: "Google chưa trả mã xác thực về website. Hãy thử đăng nhập lại.", exchange_failed: "Google đã chuyển về website nhưng Supabase không đổi được mã đăng nhập. Vui lòng kiểm tra log Render để biết nguyên nhân.", no_session: "Supabase chưa tạo được phiên đăng nhập. Vui lòng thử lại.", callback_failed: "Có lỗi xảy ra khi hoàn tất đăng nhập Google. Vui lòng thử lại." };
export default function AuthForm({ oauthError, hideGoogle = false, nextPath, onSuccess }: { oauthError?: string; hideGoogle?: boolean; nextPath?: string; onSuccess?: () => void }) {
  const router=useRouter();
  const [mode,setMode]=useState<"signin"|"signup">("signin");
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState(oauthError ? (oauthMessages[oauthError] ?? "Đăng nhập Google chưa hoàn tất. Vui lòng thử lại.") : "");
  async function handleSubmit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setMessage("");setError("");
    const supabase=createSupabaseBrowserClient();const next=safeNext(nextPath ?? new URLSearchParams(window.location.search).get("next"));
    try {
      if(mode==="signup") {
        const {data,error:authError}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{display_name:name.trim()},emailRedirectTo:getPublicOrigin()+"/auth/callback?next="+encodeURIComponent(next)}});
        if(authError) throw authError;
        if(data.session){if(onSuccess) onSuccess(); else {router.push(next);router.refresh();}} else setMessage("Tài khoản đã được tạo. Hãy kiểm tra email để xác nhận, sau đó đăng nhập.");
      } else {
        const {error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(authError) throw authError;if(onSuccess) onSuccess();else {router.push(next);router.refresh();}
      }
    } catch(caught){setError(caught instanceof Error?caught.message:"Không thể xác thực. Vui lòng thử lại.");}
    finally{setBusy(false);}
  }
  async function handleGoogleSignIn() {
    setBusy(true);setMessage("");setError("");
    const supabase=createSupabaseBrowserClient();
    const next=safeNext(nextPath ?? new URLSearchParams(window.location.search).get("next"));
    try {
      const {error:authError}=await supabase.auth.signInWithOAuth({
        provider:"google",
        options:{redirectTo:getPublicOrigin()+"/auth/callback?next="+encodeURIComponent(next)}
      });
      if(authError) throw authError;
    } catch(caught) {
      setError(caught instanceof Error?caught.message:"Không thể đăng nhập bằng Google. Vui lòng thử lại.");
      setBusy(false);
    }
  }
  return <section className="auth-card">
    <div className="auth-tabs" role="tablist" aria-label="Chọn hình thức tài khoản">
      <button type="button" className={mode==="signin"?"active":""} onClick={()=>{setMode("signin");setError("");setMessage("");}}>Đăng nhập</button>
      <button type="button" className={mode==="signup"?"active":""} onClick={()=>{setMode("signup");setError("");setMessage("");}}>Tạo tài khoản</button>
    </div>
    <form className="auth-form" onSubmit={handleSubmit}>
      {mode==="signup"&&<label>Họ và tên<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required maxLength={80} placeholder="Tên hiển thị"/></label>}
      <label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label>
      <label>Mật khẩu<input type="password" autoComplete={mode==="signin"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} placeholder="Ít nhất 8 ký tự"/></label>
      <button className="button-primary auth-submit" type="submit" disabled={busy}>{busy?"Đang xử lý…":mode==="signin"?"Đăng nhập":"Tạo tài khoản"}</button>
    </form>
    {!hideGoogle && (<>
    <div style={{display:"flex",alignItems:"center",gap:12,margin:"18px 0",color:"var(--muted)",fontSize:12}}>
            <span style={{height:1,flex:1,background:"var(--line)"}} />
            <span>Hoặc tiếp tục với</span>
            <span style={{height:1,flex:1,background:"var(--line)"}} />
          </div>
          <button type="button" onClick={handleGoogleSignIn} disabled={busy} aria-label="Đăng nhập bằng Google" style={{width:"100%",minHeight:46,display:"flex",alignItems:"center",justifyContent:"center",gap:10,border:"1px solid var(--line)",borderRadius:10,background:"var(--surface)",color:"var(--ink)",fontWeight:700,cursor:busy?"wait":"pointer",opacity:busy ? 0.65 : 1}}>
            <span aria-hidden="true" style={{fontSize:19,fontWeight:800,color:"#4285F4"}}>G</span>
            {busy?"Đang chuyển đến Google…":"Đăng nhập bằng Google"}
          </button>
    </>)}
    {error&&<p className="auth-error" role="alert">{error}</p>}{message&&<p className="auth-message" role="status">{message}</p>}
    <p className="auth-note">Bài làm nháp trên thiết bị vẫn được lưu cục bộ. Đăng nhập để đồng bộ và nộp bài lên tài khoản.</p>
  </section>;
}
