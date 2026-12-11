import { Input } from '@/components/ui/input';
import { Search, X } from 'lucide-react';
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

const SORT_LABELS: Record<string, string> = {
  price_asc: 'Harga Termurah',
  price_desc: 'Harga Tertinggi',
};

const selectCls =
  'h-10 rounded-md border border-[#D8CFC2] bg-white px-3 text-sm text-[#1C1917] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40';

export function ProductFilters({ categories, brands, current }: ProductFiltersProps) {
  const urlWithout = (remove: 'q' | 'category_id' | 'brand_id' | 'sort') => {
    const p = new URLSearchParams();
    if (remove !== 'q' && current.q) p.set('q', current.q);
    if (remove !== 'category_id' && current.category_id) p.set('category_id', current.category_id);
    if (remove !== 'brand_id' && current.brand_id) p.set('brand_id', current.brand_id);
    if (remove !== 'sort' && current.sort) p.set('sort', current.sort);
    const qs = p.toString();
    return `/?${qs}`;
  };

  const catName = current.category_id
    ? categories.find((c) => c.id === current.category_id)?.name
    : undefined;
  const brandName = current.brand_id
    ? brands.find((b) => b.id === current.brand_id)?.name
    : undefined;

  const chips: { key: 'q' | 'category_id' | 'brand_id' | 'sort'; label: string }[] = [];
  if (current.q) chips.push({ key: 'q', label: `Cari: "${current.q}"` });
  if (catName) chips.push({ key: 'category_id', label: `Kategori: ${catName}` });
  if (brandName) chips.push({ key: 'brand_id', label: `Brand: ${brandName}` });
  if (current.sort && SORT_LABELS[current.sort]) chips.push({ key: 'sort', label: `Urut: ${SORT_LABELS[current.sort]}` });

  return (
    <div className="space-y-4">
      <form method="GET" action="/" className="space-y-3">
        <div className="relative">
          <Input
            name="q"
            defaultValue={current.q || ''}
            placeholder="Cari produk atau SKU... (contoh: oli, busi, kampas rem)"
            className="h-11 border-[#D8CFC2] bg-white pr-12 text-[#1C1917] placeholder:text-[#A8A29E] focus-visible:border-amber-500 focus-visible:ring-amber-400/40"
          />
          <button
            type="submit"
            aria-label="Cari"
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-md text-[#B45309] transition hover:bg-[#0D2B4E] hover:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
          >
            <Search size={18} />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 sm:flex-none">
          <select name="category_id" defaultValue={current.category_id || ''} className={`${selectCls} flex-1 min-w-0 text-xs sm:text-sm`}>
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>

          <select name="brand_id" defaultValue={current.brand_id || ''} className={`${selectCls} flex-1 min-w-0 text-xs sm:text-sm`}>
            <option value="">Semua Brand</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>{brand.name}</option>
            ))}
          </select>

          <select name="sort" defaultValue={current.sort || ''} className={`${selectCls} flex-1 min-w-0 text-xs sm:text-sm`}>
            <option value="">Terbaru</option>
            <option value="price_asc">Harga Termurah</option>
            <option value="price_desc">Harga Tertinggi</option>
          </select>
        </div>
      </form>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#78716C]">Filter aktif:</span>
          {chips.map((chip) => (
            <a
              key={chip.key}
              href={urlWithout(chip.key)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0D2B4E]/25 bg-[#0D2B4E]/5 py-1 pl-3 pr-2 text-xs font-medium text-[#0D2B4E] transition hover:border-[#0D2B4E]/45 hover:bg-[#0D2B4E]/10"
            >
              {chip.label}
              <X size={13} className="text-[#B45309]" />
            </a>
          ))}
          <a href="/" className="ml-auto text-xs font-semibold text-[#57534E] underline-offset-2 hover:text-[#DC2626] hover:underline">
            Hapus semua
          </a>
        </div>
      )}
    </div>
  );
}