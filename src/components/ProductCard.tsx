'use client';

import Link from 'next/link';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { API_BASE, formatRupiah, type Product } from '@/lib/api';
import { AddToCartButton } from '@/components/AddToCartButton';
import { useAuth } from '@/components/AuthContext';

const absUrl = (u?: string | null) => (!u ? '' : u.startsWith('http') ? u : `${API_BASE}${u}`);

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const auth = useAuth();
  const isAdmin = auth?.user?.role === 'admin';
  return (
    <Card className="flex h-full flex-col overflow-hidden border-[#E7E0D6] bg-[#FFFDFA] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F59E0B]/70 hover:shadow-[0_18px_38px_-20px_rgba(13,43,78,0.45)]">
      <Link href={`/products/${product.id}`} className="group block overflow-hidden bg-[#F1ECE4]">
        {product.image_url ? (
          <img
            src={absUrl(product.image_url)}
            alt={product.name}
            className="h-32 w-full object-cover sm:h-full sm:aspect-[4/3] transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-4xl">🔧</div>
        )}
      </Link>

      <CardContent className="flex flex-1 flex-col p-4">
        {product.categories && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#B45309]">
            {product.categories.name}
          </p>
        )}

        <Link href={`/products/${product.id}`} className="mb-1 block">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm sm:text-base font-semibold text-[#0B1F33] transition hover:text-[#B45309]">
            {product.name}
          </h3>
        </Link>

        {product.description && product.description.trim() && (
          <p className="mb-2 line-clamp-2 text-xs text-[#57534E]">{product.description}</p>
        )}

        {product.brands && <p className="mb-2 text-sm text-[#78716C]">{product.brands.name}</p>}

        <p className="mt-auto text-lg font-extrabold tabular-nums text-[#0D2B4E]">
          {formatRupiah(product.price)}
        </p>
      </CardContent>

      <CardFooter className="border-t border-[#EFE9E0] p-4 pt-3">
        <div className="w-full">
          {isAdmin ? <button disabled className="w-full rounded-md bg-gray-300 py-2 text-sm font-semibold text-gray-500 cursor-not-allowed">🔒 Mode Admin</button> : <AddToCartButton product={product} />}
        </div>
      </CardFooter>
    </Card>
  );
}