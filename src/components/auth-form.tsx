"use client";
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
function safeNext(value: string | null) { return value && value.startsWith("/") && !value.startsWith("//") ? value : "/practice"; }
export default function AuthForm() {
  const router=useRouter();
  const [mode,setMode]=useState<"signin"|"signup">("signin");
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState("");
  async function handleSubmit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setMessage("");setError("");
    const supabase=createSupabaseBrowserClient();const next=safeNext(new URLSearchParams(window.location.search).get("next"));
    try {
      if(mode==="signup") {
        const {data,error:authError}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{display_name:name.trim()},emailRedirectTo:window.location.origin+"/auth/callback?next="+encodeURIComponent(next)}});
        if(authError) throw authError;
        if(data.session){router.push(next);router.refresh();} else setMessage("Tài khoản đã được tạo. Hãy kiểm tra email để xác nhận, sau đó đăng nhập.");
      } else {
        const {error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(authError) throw authError;router.push(next);router.refresh();
      }
    } catch(caught){setError(caught instanceof Error?caught.message:"Không thể xác thực. Vui lòng thử lại.");}
    finally{setBusy(false);}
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
    {error&&<p className="auth-error" role="alert">{error}</p>}{message&&<p className="auth-message" role="status">{message}</p>}
    <p className="auth-note">Bài làm nháp trên thiết bị vẫn được lưu cục bộ. Đăng nhập để đồng bộ và nộp bài lên tài khoản.</p>
  </section>;
}
