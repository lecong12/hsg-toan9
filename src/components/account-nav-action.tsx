"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AccountNavAction({ loggedIn, mobile = false }: { loggedIn: boolean; mobile?: boolean }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function signOut() {
    if (busy) return;
    setBusy(true);
    const { error } = await createSupabaseBrowserClient().auth.signOut();
    setBusy(false);
    if (!error) {
      router.replace("/");
      router.refresh();
    }
  }

  const label = busy ? "Đang đăng xuất…" : loggedIn ? "Đăng xuất" : "Đăng nhập";
  if (!loggedIn) return <Link className={mobile ? undefined : "nav-account"} href="/auth">{label}</Link>;
  return <button type="button" className={mobile ? "mobile-account-action" : "nav-account nav-account-button"} onClick={signOut} disabled={busy}>{label}</button>;
}
