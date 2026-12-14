import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "HSG Toán 9", description: "Ngân hàng đề thi, bài toán và phương pháp HSG Toán 9" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
