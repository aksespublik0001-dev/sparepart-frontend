'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Package, ShoppingCart } from 'lucide-react';
import { getCategoryIcon } from '@/lib/categoryIcons';
import { API_BASE, formatRupiah, type Product } from '@/lib/api';
import { useCart } from '@/lib/cart';
import { useAuth } from '@/components/AuthContext';

const absUrl = (u?: string | null) => (!u ? '' : u.startsWith('http') ? u : `${API_BASE}${u}`);

function ProductCard({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  const cart = useCart();
  const auth = useAuth();
  const isAdmin = auth?.user?.role === 'admin';
  const cartItem = cart.find((i) => i.product_id === product.id);
  const qtyInCart = cartItem?.quantity ?? 0;

  const { icon: Icon, color, bg } = getCategoryIcon(product.categories?.name);

  return (
    <div className="group flex flex-col rounded-xl border border-[#E7E0D6] bg-[#FFFDFA] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F59E0B]/70 hover:shadow-[0_18px_38px_-20px_rgba(13,43,78,0.45)]">
      <Link href={`/products/${product.id}`} className="block flex-1 p-4">
        <div className="mb-3 relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-[#F1ECE4]">
          {product.image_url ? (
            <Image
              src={absUrl(product.image_url)}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className={`flex h-full w-full items-center justify-center ${bg}`}>
              <Icon size={40} className={color} />
            </div>
          )}
        </div>

        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[#0B1F33]">
          {product.name}
        </h3>
        <p className="mt-1 text-xs tabular-nums text-[#A8A29E]">
          Part: <span className="font-mono">{product.sku}</span>
        </p>
        <p className="mt-2 text-base font-extrabold tabular-nums text-[#0D2B4E]">
          {formatRupiah(product.price)}
        </p>
      </Link>

      <div className="border-t border-[#EFE9E0] p-3">
        <button
          type="button"
          disabled={isAdmin}
          onClick={() => { if (!isAdmin) onAdd(product); }}
          className={`flex w-full items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-amber-400/50 ${
            qtyInCart > 0
              ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              : 'bg-orange-700 text-white shadow-sm hover:bg-orange-800 active:bg-orange-900'
          }`}
        >
          <ShoppingCart size={14} />
          {isAdmin ? '🔒 Admin' : qtyInCart > 0 ? `${qtyInCart} di keranjang` : 'Tambah'}
        </button>
      </div>
    </div>
  );
}

export function ProductGrid({
  products,
  loading,
  onAdd,
}: {
  products: Product[];
  loading: boolean;
  onAdd: (product: Product) => void;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-[#E7E0D6] bg-[#FFFDFA] p-4">
            <div className="mb-3 aspect-[4/3] animate-pulse rounded-lg bg-[#F1ECE4]" />
            <div className="mb-2 h-4 w-3/4 animate-pulse rounded bg-[#F1ECE4]" />
            <div className="mb-2 h-3 w-1/2 animate-pulse rounded bg-[#F1ECE4]" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-[#F1ECE4]" />
            <div className="mt-3 h-9 animate-pulse rounded bg-[#F1ECE4]" />
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D8CFC2] bg-[#FFFDFA] py-16 text-center">
        <Package size={40} className="mx-auto mb-3 text-[#B45309]/50" />
        <p className="text-sm text-[#57534E]">Tidak ada produk yang cocok dengan pencarianmu.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} onAdd={onAdd} />
      ))}
    </div>
  );
}