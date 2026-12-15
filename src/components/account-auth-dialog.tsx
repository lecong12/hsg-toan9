"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import AuthForm from "@/components/auth-form";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const subscribeToMount = () => () => {};

function publicOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (!["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname)) return url.origin;
    } catch {}
  }
  return process.env.NODE_ENV === "production" ? "https://hsg-toan9.onrender.com" : window.location.origin;
}

export default function AccountAuthDialog({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [emailMode, setEmailMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mounted = useSyncExternalStore(subscribeToMount, () => true, () => false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function signInGoogle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const next = pathname && pathname.startsWith("/") ? pathname : "/";
      const { error: authError } = await createSupabaseBrowserClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: publicOrigin() + "/auth/callback?next=" + encodeURIComponent(next),
          queryParams: { prompt: "select_account" }
        }
      });
      if (authError) throw authError;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể đăng nhập bằng Google. Vui lòng thử lại.");
      setBusy(false);
    }
  }

  function completeLogin() {
    onClose();
    router.refresh();
  }

  if (!mounted) return null;

  return createPortal(
    <div className="account-auth-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="account-auth-dialog" role="dialog" aria-modal="true" aria-labelledby="account-auth-title">
        <button type="button" className="account-auth-close" onClick={onClose} aria-label="Đóng cửa sổ">×</button>
        <p className="eyebrow">Không gian học tập cá nhân</p>
        <h2 id="account-auth-title">Đăng nhập</h2>
        <p className="account-auth-description">Đăng nhập để lưu bài giải và theo dõi kết quả luyện tập.</p>
        <button type="button" className="account-google-primary" onClick={signInGoogle} disabled={busy}>
          <span aria-hidden="true">G</span>{busy ? "Đang chuyển đến Google…" : "Tiếp tục với Google"}
        </button>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="button" className="account-email-toggle" aria-expanded={emailMode} onClick={() => setEmailMode((value) => !value)}>
          {emailMode ? "Ẩn đăng nhập bằng email" : "Đăng nhập bằng email"}
          <span aria-hidden="true">{emailMode ? "−" : "+"}</span>
        </button>
        {emailMode && <AuthForm hideGoogle nextPath={pathname ?? "/"} onSuccess={completeLogin} />}
        <p className="auth-note">Bạn có thể tiếp tục xem Kho đề mà không cần đăng nhập.</p>
      </section>
    </div>,
    document.body
  );
}
