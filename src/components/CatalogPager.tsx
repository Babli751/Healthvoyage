import Link from "next/link";

// Public catalog pagination. basePath already carries the locale prefix.
function href(basePath: string, params: Record<string, string | undefined>, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function CatalogPager({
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

  const nums: (number | "…")[] = [];
  const start = Math.max(2, page - 1);
  const end = Math.min(pages - 1, page + 1);
  nums.push(1);
  if (start > 2) nums.push("…");
  for (let i = start; i <= end; i++) nums.push(i);
  if (end < pages - 1) nums.push("…");
  if (pages > 1) nums.push(pages);

  return (
    <nav className="catpager" aria-label="Pagination">
      {page > 1 && (
        <Link className="catpager-btn" href={href(basePath, params, page - 1)} rel="prev" scroll>‹</Link>
      )}
      {nums.map((n, i) =>
        n === "…" ? (
          <span key={`e${i}`} className="catpager-gap">…</span>
        ) : (
          <Link
            key={n}
            href={href(basePath, params, n)}
            className={`catpager-num ${n === page ? "active" : ""}`}
            aria-current={n === page ? "page" : undefined}
            scroll
          >
            {n}
          </Link>
        )
      )}
      {page < pages && (
        <Link className="catpager-btn" href={href(basePath, params, page + 1)} rel="next" scroll>›</Link>
      )}
    </nav>
  );
}
