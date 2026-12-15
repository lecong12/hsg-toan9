export default function SearchLoading() {
  return (
    <main className="route-loading" aria-label="Đang cập nhật kết quả" aria-busy="true">
      <div className="route-loading-bar title" />
      <div className="route-loading-bar wide" />
      <div className="route-loading-bar card" />
      <div className="route-loading-bar card" />
    </main>
  );
}
