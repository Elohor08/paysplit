import { ChevronLeft, ChevronRight } from "lucide-react";

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// 1 2 3 4 5 … 10, sliding as you move through the pages.
function pageList(current, total) {
  if (total <= 7) return range(1, total);
  if (current <= 4) return [1, 2, 3, 4, 5, "…", total];
  if (current >= total - 3) return [1, "…", ...range(total - 4, total)];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

export default function Pagination({ page, totalPages, onChange }) {
  const arrow = "flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-slate-100 disabled:text-slate-300 disabled:hover:bg-transparent";

  return (
    <nav aria-label="Pagination" className="flex items-center gap-1.5">
      <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className={arrow}>
        <ChevronLeft className="h-4 w-4" />
      </button>

      {pageList(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-sm text-muted">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page ? "page" : undefined}
            onClick={() => onChange(p)}
            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm ${
              p === page ? "bg-ink font-medium text-white" : "text-ink hover:bg-slate-100"
            }`}
          >
            {p}
          </button>
        )
      )}

      <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className={arrow}>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}