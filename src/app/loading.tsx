export default function Loading() {
  return (
    <main className="route-loading" aria-label="Đang tải nội dung" aria-busy="true">
      <div className="route-loading-bar" style={{ width: "150px" }} />
      <div className="route-loading-bar title" />
      <div className="route-loading-bar wide" />
      <div className="route-loading-bar" style={{ width: "55%" }} />
      <div className="route-loading-bar card" />
      <div className="route-loading-bar card" />
    </main>
  );
}
