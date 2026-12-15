type Props = { email: string; displayName: string; provider: string };

export default function AccountPanel({ email, displayName, provider }: Props) {
  return (
    <section className="auth-card account-profile-card" aria-label="Thông tin tài khoản">
      <div className="account-profile-heading">
        <span className="account-avatar" aria-hidden="true">{(displayName || email || "H").charAt(0).toUpperCase()}</span>
        <div>
          <strong>{displayName || email.split("@")[0]}</strong>
          <span>Đang đăng nhập bằng {provider === "google" ? "Google" : "Email"}</span>
        </div>
      </div>
      <label className="account-email-label">Email
        <input value={email} readOnly aria-label="Email tài khoản" />
      </label>
      <p className="account-profile-note">Các chức năng làm bài, đề thi và lịch sử luyện tập được truy cập tại mục <a href="/practice">Luyện tập</a>.</p>
    </section>
  );
}
