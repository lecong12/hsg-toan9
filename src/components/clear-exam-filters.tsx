import Link from "next/link";

export default function ClearExamFilters() {
  return (
    <Link className="filter-reset" href="/exams">
      Xóa bộ lọc
    </Link>
  );
}
