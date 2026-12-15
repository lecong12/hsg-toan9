"use client";

export default function ClearExamFilters() {
  return (
    <button
      className="filter-reset"
      type="button"
      onClick={() => window.location.assign("/exams")}
    >
      Xóa bộ lọc
    </button>
  );
}
