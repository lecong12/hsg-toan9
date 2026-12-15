import AuthForm from "@/components/auth-form";
export const metadata = { title: "Tài khoản học sinh | Kho đề HSG Toán 9", description: "Đăng nhập để lưu bài giải và theo dõi tiến bộ." };
export default function AuthPage() {
  return <main className="auth-page"><div className="page-intro"><p className="eyebrow">Không gian học tập cá nhân</p><h1>Tài khoản học sinh</h1><p>Đăng nhập để lưu bài giải trên nhiều thiết bị, nộp bài và theo dõi kết quả luyện tập.</p></div><AuthForm /></main>;
}
