"use client";

import { usePathname, useRouter } from "next/navigation";

export default function GlobalBackButton() {
  const router = useRouter();
  const pathname = usePathname();
  if (!pathname || pathname === "/") return null;

  const fallback = pathname.startsWith("/solve/")
    ? "/search"
    : pathname.startsWith("/exams/")
      ? "/exams"
      : pathname === "/practice/history"
        ? "/practice"
        : "/";

  function goBack() {
    const referrer = document.referrer;
    if (referrer) {
      try {
        if (new URL(referrer).origin === window.location.origin) {
          router.back();
          return;
        }
      } catch {
        // Fall through to a safe in-app destination.
      }
    }
    router.push(fallback);
  }

  return (
    <div className="global-backbar">
      <button type="button" className="global-back-button" onClick={goBack} aria-label="Quay lại trang trước">
        <span aria-hidden="true">←</span> Quay lại
      </button>
    </div>
  );
}
