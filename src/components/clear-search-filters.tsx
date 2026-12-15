"use client";

import { useRouter } from "next/navigation";

export default function ClearSearchFilters() {
  const router = useRouter();
  return (
    <button className="filter-reset" type="button" onClick={() => router.replace("/search")}>
      ↺ Xóa bộ lọc
    </button>
  );
}
