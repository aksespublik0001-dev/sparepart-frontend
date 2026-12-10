import { Navbar } from '@/components/Navbar';
import { getCategories } from '@/lib/api';
import Link from 'next/link';

export const instant = false;

export const metadata = {
  title: 'Semua Kategori Sparepart - SparepartKu',
  description: 'Jelajahi sparepart berdasarkan kategori: mesin, rem, oli, filter, kelistrikan, dan lainnya.',
};

export default async function CategoriesPage() {
  const { categories } = await getCategories();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <div className="text-sm text-gray-500 mb-4">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-900 font-medium">Kategori</span>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-6">Semua Kategori</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.id}`}
              className="block p-6 bg-white rounded-lg border hover:shadow-md hover:border-blue-300 transition"
            >
              <div className="text-3xl mb-3">🔧</div>
              <h2 className="font-semibold text-gray-900 text-lg">{cat.name}</h2>
              {cat.description && (
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{cat.description}</p>
              )}
              <p className="text-sm text-blue-600 font-medium mt-3">
                {cat._count.products} produk →
              </p>
            </Link>
          ))}
        </div>

        {categories.length === 0 && (
          <p className="text-center text-gray-500 py-20">Belum ada kategori.</p>
        )}
      </div>
    </div>
  );
}