"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import AccountAuthDialog from "@/components/account-auth-dialog";

export default function AccountNavAction({ loggedIn, mobile = false }: { loggedIn: boolean; mobile?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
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
  if (!loggedIn) {
    return (
      <>
        <button type="button" className={mobile ? "mobile-account-action" : "nav-account nav-account-button"} onClick={() => setDialogOpen(true)}>
          {label}
        </button>
        {dialogOpen && <AccountAuthDialog onClose={() => setDialogOpen(false)} />}
      </>
    );
  }
  return <button type="button" className={mobile ? "mobile-account-action" : "nav-account nav-account-button"} onClick={signOut} disabled={busy}>{label}</button>;
}
