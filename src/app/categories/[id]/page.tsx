import { Navbar } from '@/components/Navbar';
import { ProductCard } from '@/components/ProductCard';
import { getCategories, getProducts } from '@/lib/api';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const { categories } = await getCategories();
    const category = categories.find((c) => c.id === id);
    return {
      title: category
        ? `Sparepart ${category.name} - SparepartKu`
        : 'Kategori Tidak Ditemukan - SparepartKu',
      description: category?.description || `Sparepart kategori ${category?.name || ''} original dan berkualitas.`,
    };
  } catch {
    return { title: 'Kategori - SparepartKu' };
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [categoriesData, productsData] = await Promise.all([
    getCategories(),
    getProducts({ category_id: id, limit: 24 }),
  ]);

  const category = categoriesData.categories.find((c) => c.id === id);
  if (!category) notFound();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <div className="text-sm text-gray-500 mb-4">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/categories" className="hover:text-blue-600">Kategori</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-900 font-medium">{category.name}</span>
        </div>

        {/* Header Kategori */}
        <div className="bg-white rounded-lg border p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900">{category.name}</h1>
          {category.description && (
            <p className="text-gray-600 mt-2">{category.description}</p>
          )}
          <p className="text-sm text-gray-500 mt-3">
            {productsData.total} produk dalam kategori ini
          </p>
        </div>

        {/* Grid Produk */}
        {productsData.products.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-lg border">
            <p className="text-5xl mb-4">📦</p>
            <p className="text-lg text-gray-600">Belum ada produk di kategori ini.</p>
            <Link href="/products" className="text-blue-600 hover:underline mt-2 inline-block">
              Lihat semua produk
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {productsData.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}