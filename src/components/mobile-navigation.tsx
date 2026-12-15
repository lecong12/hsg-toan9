"use client";

import { useState } from "react";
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
  { href: "/solutions", label: "Thư viện lời giải" },
  { href: "/practice/history", label: "Lịch sử luyện tập" },
];

export default function MobileNavigation({ loggedIn = false }: { loggedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="mobile-navigation">
      <Link className="mobile-home-button" href="/" aria-label="Về trang chủ" onClick={() => setOpen(false)}>
        <span aria-hidden="true">⌂</span><span>Trang chủ</span>
      </Link>
      <ThemeToggle />
      <button className="mobile-menu-button" type="button" aria-expanded={open} aria-controls="mobile-site-menu" onClick={() => setOpen((value) => !value)}>
        <span className="mobile-menu-icon" aria-hidden="true">{open ? "×" : "☰"}</span>
        <span>{open ? "Đóng" : "Điều hướng"}</span>
      </button>
      {open && (
        <nav className="mobile-menu-panel" id="mobile-site-menu" aria-label="Điều hướng trên điện thoại">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined} onClick={() => setOpen(false)}>Trang chủ</Link>
          <AccountNavAction loggedIn={loggedIn} mobile />
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} onClick={() => setOpen(false)}>{link.label}</Link>
          ))}
        </nav>
      )}
    </div>
  );
}
