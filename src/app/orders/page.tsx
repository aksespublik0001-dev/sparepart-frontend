'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Package, Eye, Truck, Search, Filter, ChevronLeft, ChevronRight, ArrowLeft, X } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { apiFetch, formatRupiah } from '@/lib/api';
import { getToken } from '@/lib/auth';

const SM: Record<string, [string, string]> = {
  pending: ['MENUNGGU BAYAR', 'bg-amber-100 text-amber-800'],
  paid: ['DIBAYAR', 'bg-blue-100 text-blue-800'],
  shipped: ['DIKIRIM', 'bg-violet-100 text-violet-800'],
  delivered: ['SELESAI', 'bg-green-100 text-green-800'],
  cancelled: ['DIBATALKAN', 'bg-red-100 text-red-800'],
};

const STATUS_FILTERS = [
  { key: '', label: 'Semua' },
  { key: 'pending', label: 'Menunggu Bayar' },
  { key: 'paid', label: 'Dibayar' },
  { key: 'shipped', label: 'Dikirim' },
  { key: 'delivered', label: 'Selesai' },
  { key: 'cancelled', label: 'Dibatalkan' },
];

const PER_PAGE = 10;

const tgl = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const token = typeof window !== 'undefined' ? getToken() : null;

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    apiFetch<any>('/api/orders', { token })
      .then((r) => setOrders(r.orders ?? []))
      .catch((e) => setError(e.message || 'Gagal memuat daftar order'))
      .finally(() => setLoading(false));
  }, [token]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number?.toLowerCase().includes(q) ||
        o.order_items?.some((i: any) => i.product_name?.toLowerCase().includes(q))
      );
    });
  }, [orders, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  useEffect(() => { setPage(1); }, [search, statusFilter]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto px-4 py-24 text-center text-gray-500">Memuat order...</div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto max-w-md px-4 py-24 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Silakan Login</h1>
          <p className="mt-2 text-sm text-gray-600">Login untuk melihat daftar order Anda.</p>
          <Button className="mt-6" asChild><Link href="/login">Login</Link></Button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto max-w-md px-4 py-24 text-center">
          <h1 className="text-2xl font-bold text-red-600">Gagal Memuat Order</h1>
          <p className="mt-2 text-sm text-gray-600">{error}</p>
          <Button className="mt-6" onClick={() => window.location.reload()}>Coba Lagi</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <Link href="/" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={14} /> Kembali
        </Link>

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Order Saya</h1>
          <p className="mt-1 text-sm text-gray-500">{orders.length} order total</p>
        </div>

        {/* SEARCH + FILTER */}
        <Card className="mb-6 border-gray-200 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nomor order atau nama barang..."
                  className={`w-full rounded-lg border border-gray-200 bg-white py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 ${search ? 'pl-9 pr-24' : 'pl-9 pr-3'}`}
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-12 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50 hover:text-red-700"
                    title="Hapus pencarian"
                    aria-label="Hapus pencarian"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto">
                <Filter size={14} className="shrink-0 text-gray-400" />
                {STATUS_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setStatusFilter(f.key)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      statusFilter === f.key
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {(search || statusFilter) && (
              <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
                <span>
                  Menampilkan <strong className="text-gray-800">{filtered.length}</strong> dari {orders.length} order
                </span>
                <button
                  onClick={() => { setSearch(''); setStatusFilter(''); }}
                  className="font-medium text-blue-600 hover:text-blue-800"
                >
                  Reset semua
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* LIST ORDER */}
        {paged.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Package size={48} className="mx-auto text-gray-300" />
              <h2 className="mt-4 text-xl font-bold text-gray-900">
                {orders.length === 0 ? 'Belum Ada Order' : 'Tidak Ada Hasil'}
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                {orders.length === 0
                  ? 'Anda belum pernah melakukan pemesanan.'
                  : 'Coba ubah kata kunci atau reset filter.'}
              </p>
              {orders.length === 0 && (
                <Button className="mt-6" asChild><Link href="/">Mulai Belanja</Link></Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="space-y-4">
              {paged.map((o) => {
                const s = SM[o.status] ?? [o.status, 'bg-gray-100 text-gray-700'];
                return (
                  <Card key={o.id} className="border-gray-200 shadow-sm transition hover:shadow-md">
                    <CardContent className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/orders/${o.id}`}
                              className="font-mono text-sm font-bold text-blue-700 hover:text-blue-900"
                            >
                              {o.order_number}
                            </Link>
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s[1]}`}>{s[0]}</span>
                            {o.status === 'shipped' && o.tracking_number && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
                                <Truck size={11} /> {o.tracking_number}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-gray-500">{tgl(o.created_at)}</p>
                          <p className="mt-2 text-sm text-gray-700">
                            {(o.order_items ?? []).length} item · <strong>{formatRupiah(o.total_amount)}</strong>
                          </p>
                        </div>

                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/orders/${o.id}`}>
                            <Eye size={14} className="mr-1.5" /> Detail
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-semibold transition ${
                      p === safePage
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={16} />
                </button>
                <span className="ml-3 text-xs text-gray-500">
                  Halaman {safePage} dari {totalPages}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}