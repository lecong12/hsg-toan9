import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import "./learning.css";
import "katex/dist/katex.min.css";
import ThemeToggle from "@/components/theme-toggle";
import MobileNavigation from "@/components/mobile-navigation";

export const metadata: Metadata = {
  title: "HSG Toán 9 | Kho đề",
  description: "Ngân hàng đề thi, bài toán, lời giải và phương pháp bồi dưỡng học sinh giỏi Toán lớp 9."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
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
          <Link href="/search">Tra cứu</Link>
          <Link href="/topics">Chuyên đề</Link>
          <Link href="/practice">Luyện tập</Link>
          <Link href="/auth">Tài khoản</Link>
          <ThemeToggle />
          <Link className="nav-cta" href="/search">Khám phá Kho đề <span aria-hidden="true">↗</span></Link>
        </nav>
        <MobileNavigation />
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
