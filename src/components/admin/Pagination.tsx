import Link from "next/link";

// Slice an array for the current page.
export function paginate<T>(rows: T[], page: number, perPage: number): T[] {
  const start = (page - 1) * perPage;
  return rows.slice(start, start + perPage);
}

// Clamp a raw ?page value to a valid page number.
export function pageNum(raw: string | undefined, total: number, perPage: number): number {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(Math.floor(n), pages);
}

// Build a URL for a given page, preserving the other query params.
function href(basePath: string, params: Record<string, string | undefined>, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  if (page > 1) sp.set("page", String(page));
  else sp.delete("page");
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function Pagination({
  basePath,
  params = {},
  page,
  total,
  perPage,
}: {
  basePath: string;
  params?: Record<string, string | undefined>;
  page: number;
  total: number;
  perPage: number;
}) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;

  // Compact window of page numbers around the current page.
  const nums: (number | "…")[] = [];
  const push = (n: number) => nums.push(n);
  const windowStart = Math.max(2, page - 1);
  const windowEnd = Math.min(pages - 1, page + 1);
  push(1);
  if (windowStart > 2) nums.push("…");
  for (let i = windowStart; i <= windowEnd; i++) push(i);
  if (windowEnd < pages - 1) nums.push("…");
  if (pages > 1) push(pages);

  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  return (
    <nav className="apager" aria-label="Pagination">
      <span className="apager-info">{from}–{to} of {total}</span>
      <div className="apager-ctrls">
        {page > 1 && (
          <Link className="apager-btn" href={href(basePath, params, page - 1)} rel="prev">‹ Prev</Link>
        )}
        {nums.map((n, i) =>
          n === "…" ? (
            <span key={`e${i}`} className="apager-gap">…</span>
          ) : (
            <Link
              key={n}
              href={href(basePath, params, n)}
              className={`apager-num ${n === page ? "active" : ""}`}
              aria-current={n === page ? "page" : undefined}
            >
              {n}
            </Link>
          )
        )}
        {page < pages && (
          <Link className="apager-btn" href={href(basePath, params, page + 1)} rel="next">Next ›</Link>
        )}
      </div>
    </nav>
  );
}
