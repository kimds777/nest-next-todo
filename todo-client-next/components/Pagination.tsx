import { cn } from "@/lib/cn";

interface PaginationProps {
  page: number;
  totalPages: number;
  startPage: number;
  endPage: number;
  onChange: (page: number) => void;
}

const base =
  "grid size-[38px] place-items-center rounded-[9px] text-sm transition-colors enabled:cursor-pointer disabled:text-faint";

export function Pagination({
  page,
  totalPages,
  startPage,
  endPage,
  onChange,
}: PaginationProps) {
  const pages = Array.from(
    { length: Math.max(endPage - startPage + 1, 0) },
    (_, index) => startPage + index,
  );

  return (
    <nav aria-label="페이지" className="flex justify-center gap-1">
      <button
        type="button"
        aria-label="첫 페이지"
        className={cn(base, "text-base enabled:hover:bg-subtle")}
        onClick={() => onChange(1)}
        disabled={page === 1}
      >
        «
      </button>
      <button
        type="button"
        aria-label="이전 페이지"
        className={cn(base, "text-base enabled:hover:bg-subtle")}
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
      >
        ‹
      </button>

      {pages.map((pageNumber) => (
        <button
          key={pageNumber}
          type="button"
          aria-current={page === pageNumber ? "page" : undefined}
          className={cn(
            base,
            page === pageNumber
              ? "bg-fg font-semibold text-surface"
              : "hover:bg-subtle",
          )}
          onClick={() => onChange(pageNumber)}
        >
          {pageNumber}
        </button>
      ))}

      <button
        type="button"
        aria-label="다음 페이지"
        className={cn(base, "text-base enabled:hover:bg-subtle")}
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
      >
        ›
      </button>
      <button
        type="button"
        aria-label="마지막 페이지"
        className={cn(base, "text-base enabled:hover:bg-subtle")}
        onClick={() => onChange(totalPages)}
        disabled={page >= totalPages}
      >
        »
      </button>
    </nav>
  );
}
