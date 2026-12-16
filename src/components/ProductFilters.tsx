'use client';

import { Input } from '@/components/ui/input';
import { Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Category, Brand } from '@/lib/api';

interface ProductFiltersProps {
  categories: Category[];
  brands: Brand[];
  current: {
    q?: string;
    category_id?: string;
    brand_id?: string;
    sort?: string;
  };
}

const selectCls =
  'h-11 rounded-md border border-[#D8CFC2] bg-white px-3 text-sm text-[#1C1917] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40';

export function ProductFilters({ current }: ProductFiltersProps) {
  const router = useRouter();

  const handleSortChange = (newSort: string) => {
    const p = new URLSearchParams();
    if (current.q) p.set('q', current.q);
    if (newSort) p.set('sort', newSort);
    const qs = p.toString();
    router.push(`/?${qs}`);
  };

  return (
    <div className="space-y-3">
      {/* ===== SATU BARIS (desktop): SEARCH (kiri, flex-1) + SORT (kanan, kecil) ===== */}
      {/* ===== STACK (HP): search di atas, sort di bawah ===== */}
      <form method="GET" action="/" className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Input
            name="q"
            defaultValue={current.q || ''}
            placeholder="Cari produk, kategori, atau brand…"
            className={`h-11 border-[#D8CFC2] bg-white text-[#1C1917] placeholder:text-[#A8A29E] focus-visible:border-amber-500 focus-visible:ring-amber-400/40 ${current.q ? 'pr-20' : 'pr-12'}`}
          />
          {current.q && (
            <Link
              href="/"
              aria-label="Reset pencarian"
              title="Hapus pencarian"
              className="absolute inset-y-0 right-10 flex w-10 items-center justify-center text-red-500 transition hover:text-red-700 focus:outline-none"
            >
              <X size={18} />
            </Link>
          )}
          <button
            type="submit"
            aria-label="Cari"
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-md text-[#B45309] transition hover:bg-[#0D2B4E] hover:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
          >
            <Search size={18} />
          </button>
        </div>

        <select
          name="sort"
          value={current.sort || ''}
          onChange={(e) => handleSortChange(e.target.value)}
          aria-label="Urutkan"
          className={`${selectCls} w-full shrink-0 sm:w-44`}
        >
          <option value="" disabled>Sort</option>
          <option value="price_asc">Harga Termurah</option>
          <option value="price_desc">Harga Tertinggi</option>
        </select>
      </form>
    </div>
  );
}