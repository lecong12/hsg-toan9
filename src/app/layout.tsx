import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import "./learning.css";
import "katex/dist/katex.min.css";
import ThemeToggle from "@/components/theme-toggle";
import MobileNavigation from "@/components/mobile-navigation";
import AccountNavAction from "@/components/account-nav-action";
import GlobalBackButton from "@/components/global-back-button";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "HSG Toán 9 | Kho đề",
  description: "Ngân hàng đề thi, bài toán, lời giải và phương pháp bồi dưỡng học sinh giỏi Toán lớp 9."
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return <html lang="vi" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{__html: `(function(){try{var t=localStorage.getItem("hsg-theme");document.documentElement.dataset.theme=(t==="light"||t==="dark")?t:"dark";}catch(e){document.documentElement.dataset.theme="dark";}})();`}} />
    </head>
    <body>
    <header className="site-header">
      <div className="nav-wrap">
        <Link className="brand" href="/">
          <span className="brand-mark">H9</span>
          <span>LUYỆN TOÁN 9<small>KHO ĐỀ LUYỆN TOÁN 9</small></span>
        </Link>
        <nav className="nav-links" aria-label="Điều hướng chính">
          <Link href="/">Trang chủ</Link>
          <Link href="/search">Tra cứu</Link>
          <Link href="/exams">Đề thi</Link>
          <Link href="/topics">Chuyên đề</Link>
          <Link href="/methods">Phương pháp</Link>
          <Link href="/principles">Nguyên lý</Link>
          <Link href="/handbook">Sổ tay</Link>
          <Link href="/practice">Luyện tập</Link>
          <Link href="/solutions">Lời giải mẫu</Link>
          <AccountNavAction loggedIn={Boolean(user)} />
          <ThemeToggle />
        </nav>
        <MobileNavigation loggedIn={Boolean(user)} />
      </div>
    </header>
    <GlobalBackButton />
    {children}
    <footer className="site-footer">
      <div className="footer-inner">
        <span><strong>HSG Toán 9</strong> · Kho đề Toán học</span>
        <span>Dữ liệu có nguồn gốc · Kiểm chứng rõ ràng · Hỗ trợ học tập</span>
      </div>
    </footer>
  </body></html>;
}
