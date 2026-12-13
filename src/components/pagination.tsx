import Link from "next/link";
import type { ReactNode } from "react";
import "./pagination.css";

type PaginationProps = {
  page: number;
  totalPages: number;
  pathname: string;
  query?: Record<string, string | undefined>;
};

export function Pagination({ page, totalPages, pathname, query }: PaginationProps) {
  if (totalPages <= 1) return null;

  function hrefFor(target: number) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(query ?? {})) {
      if (key !== "page" && value) params.set(key, value);
    }

    if (target > 1) params.set("page", String(target));
    return params.size ? `${pathname}?${params.toString()}` : pathname;
  }

  const pages = totalPages <= 7
    ? Array.from({ length: totalPages }, (_, index) => index + 1)
    : [...new Set([1, page - 1, page, page + 1, totalPages])]
      .filter((num) => num >= 1 && num <= totalPages)
      .sort((a, b) => a - b);

  const numbers: ReactNode[] = [];

  for (const [index, num] of pages.entries()) {
    if (index > 0 && num - pages[index - 1] > 1) {
      numbers.push(<span key={`gap-${num}`} className="pagination__gap" aria-hidden="true">…</span>);
    }

    numbers.push(
      num === page
        ? <span key={num} aria-current="page" aria-label={`第 ${num} 页`} className="pagination__number is-current">{num}</span>
        : <Link key={num} href={hrefFor(num)} prefetch={false} aria-label={`第 ${num} 页`} className="pagination__number">{num}</Link>,
    );
  }

  return (
    <nav className="pagination" aria-label="分页">
      {page > 1
        ? <Link href={hrefFor(page - 1)} prefetch={false} rel="prev" className="pagination__step">上一页</Link>
        : <span className="pagination__step is-disabled" aria-disabled="true">上一页</span>}
      <div className="pagination__numbers">{numbers}</div>
      <span className="pagination__summary" aria-current="page">第 {page} / {totalPages} 页</span>
      {page < totalPages
        ? <Link href={hrefFor(page + 1)} prefetch={false} rel="next" className="pagination__step">下一页</Link>
        : <span className="pagination__step is-disabled" aria-disabled="true">下一页</span>}
    </nav>
  );
}
