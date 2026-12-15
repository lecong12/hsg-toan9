"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Props = { email: string; displayName: string; provider: string };

export default function AccountPanel({ email, displayName, provider }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    setBusy(true);
    setError("");
    const { error: signOutError } = await createSupabaseBrowserClient().auth.signOut();
    if (signOutError) {
      setError("Chưa thể đăng xuất. Vui lòng thử lại.");
      setBusy(false);
      return;
    }
    router.replace("/auth");
    router.refresh();
  }

  return (
    <section className="auth-card" aria-label="Thông tin tài khoản">
      <div className="practice-summary">
        <div><strong>{displayName || email.split("@")[0]}</strong><span>Tài khoản đang đăng nhập</span></div>
        <div><strong>{provider === "google" ? "Google" : "Email"}</strong><span>Phương thức đăng nhập</span></div>
      </div>
      <div className="auth-form">
        <label>Email<input value={email} readOnly aria-label="Email tài khoản" /></label>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 20 }}>
        <a className="button-primary" href="/practice">Lịch sử luyện tập</a>
        <a className="solve-card-link" href="/search">Tìm bài toán</a>
        <button type="button" className="button-primary" onClick={handleSignOut} disabled={busy}>
          {busy ? "Đang đăng xuất…" : "Đăng xuất"}
        </button>
      </div>
      {error && <p className="auth-error" role="alert">{error}</p>}
    </section>
  );
}
