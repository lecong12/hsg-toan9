"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/theme-toggle";
import AccountNavAction from "@/components/account-nav-action";

const links = [
  { href: "/search", label: "Tra cứu bài toán" },
  { href: "/exams", label: "Đề thi" },
  { href: "/topics", label: "Chuyên đề kiến thức" },
  { href: "/methods", label: "Phương pháp giải toán" },
  { href: "/principles", label: "Nguyên lý toán học" },
  { href: "/handbook", label: "Sổ tay kiến thức" },
  { href: "/practice", label: "Phòng luyện tập" },
  { href: "/solutions", label: "Lời giải" },
  { href: "/practice/history", label: "Lịch sử luyện tập" },
];

export default function MobileNavigation({ loggedIn = false }: { loggedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (open && rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    let startX = 0;
    let startY = 0;
    let startedAtEdge = false;
    let startedInMenu = false;
    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (!touch) return;
      startX = touch.clientX;
      startY = touch.clientY;
      startedAtEdge = startX <= 28;
      startedInMenu = Boolean(rootRef.current?.querySelector("#mobile-site-menu")?.contains(event.target as Node));
    };
    const handleTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (!touch) return;
      const deltaX = touch.clientX - startX;
      if (Math.abs(touch.clientY - startY) > 75 || Math.abs(deltaX) < 55) return;
      if (!open && startedAtEdge && deltaX > 0) setOpen(true);
      if (open && startedInMenu && deltaX < 0) setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("touchstart", handleTouchStart, { passive: true });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchend", handleTouchEnd);
    };
  }, [open]);

  return (
    <div className="mobile-navigation" ref={rootRef}>
      <ThemeToggle />
      <button className="mobile-menu-button" type="button" aria-expanded={open} aria-controls="mobile-site-menu" onClick={() => setOpen((value) => !value)}>
        <span className="mobile-menu-icon" aria-hidden="true">{open ? "×" : "☰"}</span>
        <span>{open ? "Đóng" : "Điều hướng"}</span>
      </button>
      {open && (
        <>
        <div className="mobile-menu-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
        <nav className="mobile-menu-panel" id="mobile-site-menu" aria-label="Điều hướng trên điện thoại">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined} onClick={() => setOpen(false)}>Trang chủ</Link>
          <AccountNavAction loggedIn={loggedIn} mobile />
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} onClick={() => setOpen(false)}>{link.label}</Link>
          ))}
        </nav>
        </>
      )}
    </div>
  );
}
