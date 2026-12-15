import Link from "next/link";

export default function ClearSearchFilters() {
  return (
    <Link className="filter-reset" href="/search">
      ↺ Xóa bộ lọc
    </Link>
  );
}
