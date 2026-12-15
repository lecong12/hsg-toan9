import AuthForm from "@/components/auth-form";
import AccountPanel from "@/components/account-panel";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Tài khoản học sinh | Kho đề HSG Toán 9",
  description: "Quản lý tài khoản, lưu bài giải và theo dõi tiến bộ."
};

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ oauth_error?: string }> }) {\n  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    const displayName =
      (typeof user.user_metadata?.display_name === "string" && user.user_metadata.display_name) ||
      (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
      "";
    const provider = typeof user.app_metadata?.provider === "string" ? user.app_metadata.provider : "email";

    return (
      <main className="auth-page">
        <div className="page-intro">
          <p className="eyebrow">Không gian học tập cá nhân</p>
          <h1>Tài khoản học sinh</h1>
          <p>Bạn đã đăng nhập. Quản lý thông tin và tiếp tục luyện tập tại đây.</p>
        </div>
        <AccountPanel email={user.email ?? ""} displayName={displayName} provider={provider} />
      </main>
    );
  }

  return (
    <main className="auth-page">
      <div className="page-intro">
        <p className="eyebrow">Không gian học tập cá nhân</p>
        <h1>Tài khoản học sinh</h1>
        <p>Đăng nhập để lưu bài giải trên nhiều thiết bị, nộp bài và theo dõi kết quả luyện tập.</p>
      </div>
      <AuthForm oauthError={params.oauth_error} />
    </main>
  );
}
