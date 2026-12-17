import Image from 'next/image';
import { Navbar } from '@/components/Navbar';
import { AddToCartButton } from '@/components/AddToCartButton';
import { formatRupiah, apiFetch, API_BASE } from '@/lib/api';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Wrench } from 'lucide-react';

interface ProductDetail {
  id: string;
  sku: string;
  name: string;
  price: number;
  weight: number;
  is_active: boolean;
  image_url: string | null;
  brands: { id: string; name: string } | null;
  categories: { id: string; name: string } | null;
  product_vehicles: {
    vehicles: {
      id: string;
      name: string;
      brands: { id: string; name: string } | null;
    };
  }[];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const { product } = await apiFetch<{ product: ProductDetail }>(
      `/api/products/${id}`
    );
    return {
      title: `${product.name} - ${product.brands?.name || 'SparepartKu'}`,
      description: `Beli ${product.name} dari ${product.brands?.name || 'brand terpercaya'} di SparepartKu. Harga ${formatRupiah(product.price)}.`,
    };
  } catch {
    return { title: 'Produk Tidak Ditemukan - SparepartKu' };
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let product: ProductDetail;
  try {
    const data = await apiFetch<{ product: ProductDetail }>(`/api/products/${id}`);
    product = data.product;
  } catch {
    notFound();
  }

  const vehiclesByBrand: Record<string, typeof product.product_vehicles> = {};
  product.product_vehicles.forEach((pv) => {
    const brandName = pv.vehicles.brands?.name || 'Lainnya';
    if (!vehiclesByBrand[brandName]) vehiclesByBrand[brandName] = [];
    vehiclesByBrand[brandName].push(pv);
  });

  const imageUrl = product.image_url
    ? product.image_url.startsWith('http')
      ? product.image_url
      : `${API_BASE}${product.image_url}`
    : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <div className="text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <span className="mx-2">/</span>
          {product.categories && (
            <>
              <Link href={`/products?category_id=${product.categories.id}`} className="hover:text-blue-600">
                {product.categories.name}
              </Link>
              <span className="mx-2">/</span>
            </>
          )}
          <span className="text-gray-900 font-medium truncate">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* GAMBAR PRODUK */}
          <div className="relative bg-white rounded-lg border flex items-center justify-center overflow-hidden h-[320px] sm:h-[380px] lg:h-[440px]">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain p-4"
                priority
              />
            ) : (
              <div className="flex flex-col items-center gap-3 text-gray-300">
                <Wrench className="w-20 h-20" strokeWidth={1} />
                <p className="text-sm text-gray-400">Foto belum tersedia</p>
              </div>
            )}
          </div>

          <div>
            {product.categories && (
              <Link
                href={`/products?category_id=${product.categories.id}`}
                className="inline-block text-sm text-blue-600 font-medium mb-2 hover:underline"
              >
                {product.categories.name}
              </Link>
            )}

            <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>

            {product.brands && (
              <p className="text-gray-600 mb-4">
                Brand: <span className="font-medium">{product.brands.name}</span>
              </p>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-700 mb-1">Harga</p>
              <p className="text-4xl font-bold text-blue-900">{formatRupiah(product.price)}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-white border rounded-lg p-3">
                <p className="text-xs text-gray-500">SKU</p>
                <p className="font-mono text-sm font-medium">{product.sku}</p>
              </div>
              <div className="bg-white border rounded-lg p-3">
                <p className="text-xs text-gray-500">Berat</p>
                <p className="font-medium">{product.weight} gram</p>
              </div>
            </div>

            <AddToCartButton product={product} />
          </div>
        </div>

        {product.product_vehicles.length > 0 && (
          <section className="mt-12 bg-white rounded-lg border p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              🚗 Kompatibilitas Kendaraan
            </h2>
            <p className="text-gray-600 mb-4">
              Produk ini cocok untuk kendaraan berikut:
            </p>

            <div className="space-y-6">
              {Object.entries(vehiclesByBrand).map(([brandName, vehicles]) => (
                <div key={brandName}>
                  <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <span className="text-blue-600">{brandName}</span>
                    <span className="text-sm text-gray-500 font-normal">
                      ({vehicles.length} model)
                    </span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {vehicles.map((pv) => (
                      <span
                        key={pv.vehicles.id}
                        className="px-3 py-1.5 bg-gray-100 rounded-full text-sm text-gray-700 border"
                      >
                        {pv.vehicles.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}