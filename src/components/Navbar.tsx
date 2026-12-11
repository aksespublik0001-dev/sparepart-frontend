'use client';

import Link from 'next/link';
import { UserRound, Package, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/AuthContext';
import { useCart } from '@/lib/cart';

export function Navbar() {
  const auth = useAuth();
  const user = auth?.user ?? null;
  const logout = auth?.logout ?? (() => {});
  const cart = useCart() ?? [];
  const cartCount = cart.reduce((sum, i) => sum + (i.quantity ?? 0), 0);
  const isAdmin = user?.role === 'admin';
  const firstName = user?.full_name?.split(' ')[0] || 'User';

  return (
    <>
      <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-gradient-to-r from-[#081C33] via-[#0D2B4E] to-[#123A66] text-white shadow-[0_2px_14px_rgba(8,28,51,0.45)]">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href={isAdmin ? '/admin' : '/'} className="group flex items-center space-x-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-700 to-amber-700 font-bold text-white shadow-[0_0_10px_rgba(194,65,12,0.55)] transition group-hover:shadow-[0_0_16px_rgba(217,119,6,0.75)]">
              S
            </div>
            <span className="text-lg font-bold tracking-tight text-white sm:text-xl">SparepartKu</span>
          </Link>

          <div className="hidden items-center space-x-6 md:flex">
            <Link href="/" className="text-sm font-medium text-slate-300 transition hover:text-amber-300">Produk</Link>
            <Link href="/categories" className="text-sm font-medium text-slate-300 transition hover:text-amber-300">Kategori</Link>
            <Link href="/about" className="text-sm font-medium text-slate-300 transition hover:text-amber-300">Tentang</Link>
          </div>

          <div className="flex items-center space-x-1.5">
            {isAdmin ? (
              <>
                <span className="hidden items-center rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold tracking-wider text-amber-300 sm:inline-flex">
                  ADMIN
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="Logout"
                  aria-label="Logout"
                  className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10 hover:text-red-300 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <Link href="/cart" className="relative rounded-lg p-2 text-slate-200 transition hover:bg-white/10 hover:text-amber-300" aria-label="Keranjang" title="Keranjang">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="8" cy="21" r="1"></circle>
                    <circle cx="19" cy="21" r="1"></circle>
                    <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.53h9.09a2 2 0 0 0 1.95-1.57l2.65-8.23a2 2 0 0 0-1.95-1.43H4.91"></path>
                  </svg>
                  {cartCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-orange-700 text-xs font-medium text-white shadow-[0_0_8px_rgba(194,65,12,0.7)]">
                      {cartCount}
                    </span>
                  )}
                </Link>
                {user ? (
                  <>
                    <Link
                      href="/profile"
                      title="Buka profil saya"
                      aria-label="Profil saya"
                      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-200 transition hover:bg-white/10 hover:text-amber-300"
                    >
                      <UserRound size={16} className="text-slate-400" />
                      <span className="hidden sm:inline">Halo, <strong>{firstName}</strong></span>
                    </Link>
                    <Link
                      href="/orders"
                      title="Order Saya"
                      aria-label="Order Saya"
                      className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10 hover:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                    >
                      <Package size={18} />
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      title="Logout"
                      aria-label="Logout"
                      className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10 hover:text-red-300 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                    >
                      <LogOut size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="group flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                    >
                      <UserRound size={15} className="text-slate-400 transition group-hover:text-amber-300" />
                      <span className="hidden sm:inline">Masuk</span>
                    </Link>
                    <span className="h-5 w-px bg-white/20" aria-hidden="true" />
                    <Link href="/register">
                      <Button
                        size="sm"
                        className="rounded-full bg-orange-700 px-4 text-white shadow-[0_0_12px_rgba(194,65,12,0.5)] ring-1 ring-orange-500/50 transition hover:bg-orange-600 hover:shadow-[0_0_18px_rgba(217,119,6,0.65)]"
                      >
                        Daftar
                      </Button>
                    </Link>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        <div className="h-[2px] w-full bg-gradient-to-r from-orange-600 via-amber-400 to-orange-700" />
      </nav>

      {isAdmin && (
        <div className="w-full border-b border-white/10 bg-[#0A2239]">
          <div className="container mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-2">
            <p className="text-xs text-sky-100 sm:text-sm">
              <strong>Mode Admin:</strong> akun ini mengelola katalog & order, bukan berbelanja.
            </p>
            <Link href="/admin" className="whitespace-nowrap text-xs font-bold text-amber-300 hover:underline sm:text-sm">
              Buka Admin Panel →
            </Link>
          </div>
        </div>
      )}
    </>
  );
}