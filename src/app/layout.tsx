import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import "./learning.css";
import "katex/dist/katex.min.css";
import ThemeToggle from "@/components/theme-toggle";
import MobileNavigation from "@/components/mobile-navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "HSG Toán 9 | Kho đề",
  description: "Ngân hàng đề thi, bài toán, lời giải và phương pháp bồi dưỡng học sinh giỏi Toán lớp 9."
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const accountName = user
    ? (typeof user.user_metadata?.display_name === "string" && user.user_metadata.display_name.trim())
      || (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim())
      || (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim())
      || user.email?.split("@")[0]
      || "Tài khoản"
    : "Tài khoản";
  return <html lang="vi" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{__html: `(function(){try{var t=localStorage.getItem("hsg-theme");document.documentElement.dataset.theme=(t==="light"||t==="dark")?t:"dark";}catch(e){document.documentElement.dataset.theme="dark";}})();`}} />
    </head>
    <body>
    <header className="site-header">
      <div className="nav-wrap">
        <Link className="brand" href="/">
          <span className="brand-mark">H9</span>
          <span>HSG TOÁN 9<small>KHO ĐỀ HSG TOÁN 9</small></span>
        </Link>
        <nav className="nav-links" aria-label="Điều hướng chính">
          <Link href="/">Trang chủ</Link>
          <Link href="/search">Kho đề</Link>
          <Link href="/exams">Đề thi</Link>
          <Link href="/topics">Chuyên đề</Link>
          <Link href="/methods">Phương pháp</Link>
          <Link href="/solutions">Lời giải mẫu</Link>
          <Link href="/practice">Luyện tập</Link>
          <Link className="nav-account" href="/auth" title={user?.email ?? "Tài khoản"}>{accountName}</Link>
          <ThemeToggle />
          <Link className="nav-cta" href="/search">Khám phá <span aria-hidden="true">↗</span></Link>
        </nav>
        <MobileNavigation accountName={accountName} />
      </div>
    </header>
    {children}
    <footer className="site-footer">
      <div className="footer-inner">
        <span><strong>HSG Toán 9</strong> · Kho đề Toán học</span>
        <span>Dữ liệu có nguồn gốc · Kiểm chứng rõ ràng · Hỗ trợ học tập</span>
      </div>
    </footer>
  </body></html>;
}
