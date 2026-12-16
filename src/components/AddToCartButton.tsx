'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ShoppingCart, Heart, Minus, Plus, Check } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { addToCart, useCart } from '@/lib/cart';

export interface ProductForCart {
  id: string;
  name: string;
  sku: string;
  price: number;
  weight: number;
}

const WISH_KEY = 'sparepart_wishlist';

function readWishlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(WISH_KEY) || '[]');
  } catch {
    return [];
  }
}

export function AddToCartButton({ product }: { product: ProductForCart }) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const cart = useCart();
  const inCart = cart.find((i) => i.product_id === product.id);

  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [wished, setWished] = useState(false);

  useEffect(() => {
    setWished(readWishlist().includes(product.id));
  }, [product.id]);

  const toggleWish = () => {
    const list = readWishlist();
    const next = wished ? list.filter((id) => id !== product.id) : [...list, product.id];
    localStorage.setItem(WISH_KEY, JSON.stringify(next));
    setWished(!wished);
  };

  const handleAdd = () => {
    if (!user) {
      router.push('/login?returnUrl=' + encodeURIComponent(pathname));
      return;
    }
    addToCart(
      {
        product_id: product.id,
        product_name: product.name,
        sku: product.sku,
        price: product.price,
        weight: product.weight,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="space-y-2">
      <div className="hidden sm:flex items-center justify-between gap-2">
        <span className="text-xs text-[#78716C]">Jumlah</span>
        <div className="flex items-center rounded-md border border-[#D8CFC2] bg-white">
          <button type="button" aria-label="Kurangi" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-7 w-7 items-center justify-center text-[#57534E] transition hover:bg-[#FDF3E7] hover:text-[#B45309]">
            <Minus size={13} />
          </button>
          <span className="w-8 text-center text-sm font-semibold tabular-nums text-[#0B1F33]">{qty}</span>
          <button type="button" aria-label="Tambah" onClick={() => setQty((q) => q + 1)} className="flex h-7 w-7 items-center justify-center text-[#57534E] transition hover:bg-[#FDF3E7] hover:text-[#B45309]">
            <Plus size={13} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleAdd}
          className={`flex h-10 sm:h-10 w-full sm:flex-1 items-center justify-center gap-2 rounded-md text-sm font-semibold text-white shadow-sm transition focus:outline-none focus:ring-2 focus:ring-amber-400/50 ${
            added ? 'bg-green-600 hover:bg-green-600' : 'bg-orange-700 hover:bg-orange-800 active:bg-orange-900'
          }`}
        >
          {added ? <Check size={15} /> : <ShoppingCart size={15} />}
          {added ? '✓ Ditambahkan' : inCart ? `${inCart.quantity} di keranjang` : 'Tambah'}
        </button>
        <button
          type="button"
          onClick={toggleWish}
          aria-label={wished ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
          title={wished ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
          className={`hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition ${
            wished ? 'border-pink-300 bg-pink-50 text-pink-600' : 'border-[#D8CFC2] bg-white text-[#A8A29E] hover:border-pink-300 hover:text-pink-500'
          }`}
        >
          <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
        </button>
      </div>
    </div>
  );
}