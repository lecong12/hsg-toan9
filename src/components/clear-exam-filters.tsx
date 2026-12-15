"use client";

import Link from "next/link";

export default function ClearExamFilters() {
  return (
    <Link className="filter-reset" href="/exams" scroll={false}>
      Xóa bộ lọc
    </Link>
  );
}
