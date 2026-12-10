'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Package, X } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { apiFetch, formatRupiah } from '@/lib/api';
import { getToken } from '@/lib/auth';

const SM: Record<string, [string, string]> = {
  pending: ['Menunggu Pembayaran', 'bg-amber-100 text-amber-800'],
  paid: ['Dibayar', 'bg-blue-100 text-blue-800'],
  shipped: ['Dikirim', 'bg-violet-100 text-violet-800'],
  delivered: ['Selesai', 'bg-green-100 text-green-800'],
  cancelled: ['Dibatalkan', 'bg-red-100 text-red-800'],
};

const tgl = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso));

export default function OrdersPage() {
  const token = typeof window !== 'undefined' ? getToken() : null;

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelTarget, setCancelTarget] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    apiFetch<any>('/api/orders', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => setOrders(r.orders ?? r ?? []))
      .catch((e) => setError(e.message || 'Gagal memuat order.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [token]);

  const doCancel = async () => {
    if (!cancelTarget || !cancelReason.trim()) return;
    setCancelling(true);
    setError('');
    try {
      await apiFetch(`/api/orders/${cancelTarget.id}/cancel`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      setCancelTarget(null);
      setCancelReason('');
      setNotice('Order dibatalkan.');
      setTimeout(() => setNotice(''), 4000);
      load();
    } catch (e: any) {
      setError(e.message || 'Gagal membatalkan order.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* Navigasi deterministik: selalu ke katalog, bukan history.back() */}
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 transition hover:border-blue-400 hover:text-blue-600"
        >
          <ArrowLeft size={14} /> Lanjut Belanja
        </Link>

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Order Saya</h1>
          <p className="mt-1 text-sm text-gray-500">{orders.length} order ditemukan</p>
        </div>

        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">{notice}</div>}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-gray-500">
            <Loader2 size={18} className="animate-spin" /> Memuat order…
          </div>
        ) : orders.length === 0 ? (
          <Card>
            <CardContent className="py-20 text-center">
              <Package size={40} className="mx-auto mb-3 text-gray-300" />
              <p className="text-gray-600">Belum ada order.</p>
              <Link href="/" className="mt-2 inline-block text-blue-600 hover:underline">Mulai belanja</Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => {
              const s = SM[o.status] ?? [o.status, 'bg-gray-100 text-gray-700'];
              const items = o.order_items ?? [];
              const first = items[0];
              return (
                <Card key={o.id}>
                  <CardContent className="p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-bold text-gray-900">{o.order_number}</p>
                        <p className="mt-0.5 text-sm text-gray-500">{tgl(o.created_at)}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${s[1]}`}>{s[0]}</span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
                      <p className="text-sm text-gray-700">
                        {first ? (
                          <>
                            {first.product_name}{' '}
                            <span className="text-gray-400">
                              ({first.quantity} × {formatRupiah(first.unit_price)})
                            </span>
                            {items.length > 1 && (
                              <span className="text-gray-400"> +{items.length - 1} produk lain</span>
                            )}
                          </>
                        ) : (
                          <span className="text-gray-400">Tanpa item</span>
                        )}
                      </p>
                      <p className="text-sm font-semibold text-gray-900">{formatRupiah(o.subtotal)}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                      <div className="text-xs text-gray-500">
                        <p>Subtotal: {formatRupiah(o.subtotal)}</p>
                        <p className="mt-0.5">Ongkir: {formatRupiah(o.shipping_cost)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Total</p>
                        <p className="text-xl font-extrabold text-gray-900">{formatRupiah(o.total_amount)}</p>
                        <div className="mt-1 flex items-center justify-end gap-3">
                          {o.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => { setCancelTarget(o); setCancelReason(''); }}
                              className="text-xs text-gray-500 underline hover:text-red-600"
                            >
                              Batalkan
                            </button>
                          )}
                          <Link href={`/orders/${o.id}`} className="text-sm font-semibold text-blue-600 hover:underline">
                            Lihat Detail →
                          </Link>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => !cancelling && setCancelTarget(null)} />
          <div className="relative w-full max-w-md rounded-xl border border-gray-200 bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-red-600">Batalkan Order</h2>
              <button type="button" onClick={() => !cancelling && setCancelTarget(null)} className="text-gray-400 hover:text-gray-700" aria-label="Tutup">
                <X size={16} />
              </button>
            </div>
            <p className="mb-3 text-sm text-gray-600">
              Order <strong>{cancelTarget.order_number}</strong> senilai{' '}
              <strong>{formatRupiah(cancelTarget.total_amount)}</strong> akan dibatalkan.
            </p>
            <label className="mb-1 block text-xs font-semibold text-gray-500">Alasan pembatalan (wajib)</label>
            <textarea
              className="w-full rounded-md border border-gray-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="mis. ingin ganti alamat / tidak jadi beli"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelling}>Tutup</Button>
              <Button variant="destructive" disabled={cancelling || !cancelReason.trim()} onClick={doCancel}>
                {cancelling ? 'Membatalkan…' : 'Ya, Batalkan'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}