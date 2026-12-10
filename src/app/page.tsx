import { Navbar } from '@/components/Navbar';
import { ProductCard } from '@/components/ProductCard';
import { ProductFilters } from '@/components/ProductFilters';
import { Pagination } from '@/components/Pagination';
import { getProducts, getCategories, getBrands } from '@/lib/api';
import Link from 'next/link';

export const instant = false;

export const metadata = {
  title: 'SparepartKu - Toko Sparepart Online',
  description: 'Katalog lengkap sparepart mobil & motor original. Cari berdasarkan nama, kategori, brand, dan harga.',
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category_id?: string;
    brand_id?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;

  const [productsData, categoriesData, brandsData] = await Promise.all([
    getProducts({
      page: parseInt(params.page || '1'),
      limit: 12,
      q: params.q,
      category_id: params.category_id,
      brand_id: params.brand_id,
      sort: params.sort,
    }),
    getCategories(),
    getBrands(),
  ]);

  const activeQuery = new URLSearchParams();
  if (params.q) activeQuery.set('q', params.q);
  if (params.category_id) activeQuery.set('category_id', params.category_id);
  if (params.brand_id) activeQuery.set('brand_id', params.brand_id);
  if (params.sort) activeQuery.set('sort', params.sort);

  return (
    <div className="sp-ambient min-h-screen">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 rounded-xl border border-[#E7E0D6] bg-[#FFFDFA] p-4 shadow-[0_1px_0_#fff_inset,0_10px_28px_-18px_rgba(13,43,78,0.35)]">
          <ProductFilters
            categories={categoriesData.categories}
            brands={brandsData.brands}
            current={params}
          />
        </div>

        {productsData.products.length === 0 ? (
          <div className="rounded-xl border border-[#E7E0D6] bg-[#FFFDFA] py-20 text-center shadow-[0_10px_28px_-18px_rgba(13,43,78,0.3)]">
            <p className="mb-4 text-5xl">🔍</p>
            <p className="text-lg text-[#57534E]">Tidak ada produk yang cocok dengan pencarian Anda.</p>
            <Link href="/" className="mt-2 inline-block font-semibold text-[#1D4ED8] hover:underline">
              Reset pencarian
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {productsData.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <Pagination
          currentPage={productsData.page}
          totalPages={productsData.total_pages}
          query={activeQuery.toString()}
        />
      </div>
    </div>
  );
}