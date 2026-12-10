'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage?: number;
  totalPages?: number;
  query?: string;
  page?: number;
  totalItems?: number;
  perPage?: number;
  onPageChange?: (p: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  query = '',
  page,
  totalItems,
  perPage,
  onPageChange,
}: PaginationProps) {
  const pathname = usePathname();

  const cur = currentPage ?? page ?? 1;
  const total =
    totalPages ??
    (totalItems != null && perPage ? Math.max(1, Math.ceil(totalItems / perPage)) : 1);

  if (total <= 1) return null;

  const hrefFor = (p: number) => {
    const sp = new URLSearchParams(query);
    sp.set('page', String(p));
    return `${pathname}?${sp.toString()}`;
  };

  const start = Math.max(1, cur - 2);
  const end = Math.min(total, cur + 2);
  const pages: number[] = [];
  for (let i = start; i <= end; i++) pages.push(i);

  const base = 'inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-2 text-sm font-medium transition';
  const idle = 'border-[#D8CFC2] bg-[#FFFDFA] text-[#44403C] hover:border-[#F59E0B] hover:text-[#B45309]';
  const active = 'border-[#0D2B4E] bg-[#0D2B4E] text-white shadow-[0_6px_16px_-8px_rgba(13,43,78,0.6)]';
  const dead = 'pointer-events-none border-[#E7E0D6] bg-[#F1ECE4] text-[#C9C2B8]';

  const renderPage = (p: number) =>
    p === cur ? (
      <span key={p} className={`${base} ${active}`} aria-current="page">{p}</span>
    ) : onPageChange ? (
      <button key={p} type="button" onClick={() => onPageChange(p)} className={`${base} ${idle}`}>{p}</button>
    ) : (
      <Link key={p} href={hrefFor(p)} className={`${base} ${idle}`}>{p}</Link>
    );

  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      {cur > 1 ? (
        onPageChange ? (
          <button type="button" onClick={() => onPageChange(cur - 1)} className={`${base} ${idle}`} aria-label="Sebelumnya">
            <ChevronLeft size={16} />
          </button>
        ) : (
          <Link href={hrefFor(cur - 1)} className={`${base} ${idle}`} aria-label="Sebelumnya">
            <ChevronLeft size={16} />
          </Link>
        )
      ) : (
        <span className={`${base} ${dead}`} aria-hidden="true"><ChevronLeft size={16} /></span>
      )}

      {start > 1 && (
        <>
          {renderPage(1)}
          {start > 2 && <span className="px-1 text-[#A8A29E]">…</span>}
        </>
      )}

      {pages.map(renderPage)}

      {end < total && (
        <>
          {end < total - 1 && <span className="px-1 text-[#A8A29E]">…</span>}
          {renderPage(total)}
        </>
      )}

      {cur < total ? (
        onPageChange ? (
          <button type="button" onClick={() => onPageChange(cur + 1)} className={`${base} ${idle}`} aria-label="Berikutnya">
            <ChevronRight size={16} />
          </button>
        ) : (
          <Link href={hrefFor(cur + 1)} className={`${base} ${idle}`} aria-label="Berikutnya">
            <ChevronRight size={16} />
          </Link>
        )
      ) : (
        <span className={`${base} ${dead}`} aria-hidden="true"><ChevronRight size={16} /></span>
      )}
    </nav>
  );
}