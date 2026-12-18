'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, MapPin, Truck, Undo2, Landmark, Wallet, QrCode, Copy, Check,
  Loader2, ShieldCheck, AlertTriangle, X, Banknote,
} from 'lucide-react';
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

const tgl = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const token = typeof window !== 'undefined' ? getToken() : null;
  
  // ✅ FIX: Type assertion inline pada setiap branch ternary
  const H = useMemo(
    () => token 
      ? ({ Authorization: `Bearer ${token}` } as Record<string, string>) 
      : ({} as Record<string, string>),
    [token]
  );

  const [order, setOrder] = useState<any>(null);
  const [methods, setMethods] = useState<any[]>([]);
  const [confirmation, setConfirmation] = useState<any>(null);
  const [copied, setCopied] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = () =>
    apiFetch<any>(`/api/orders/${id}`, { headers: H }).then((r) => setOrder(r.order)).catch(() => {});

  useEffect(() => {
    if (!id || !token) return;
    loadOrder();
    apiFetch<any>('/api/payment/methods').then((r) => setMethods(r.methods ?? [])).catch(() => setMethods([]));
    apiFetch<any>(`/api/orders/${id}/payment-confirmation`, { headers: H })
      .then((r) => setConfirmation(r.confirmation))
      .catch(() => setConfirmation(null));
  }, [id, token]);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? '' : c)), 1600);
    } catch {
      setNotice('Browser menolak akses clipboard. Salin manual: ' + text);
      setTimeout(() => setNotice(''), 4000);
    }
  };

  const confirmPayment = async () => {
    setConfirming(true);
    setError('');
    try {
      const r = await apiFetch<any>(`/api/orders/${id}/confirm-payment`, {
        method: 'POST', headers: H, body: JSON.stringify({}),
      });
      setConfirmation(r.confirmation);
      setNotice('Konfirmasi pembayaran terkirim. Admin akan memverifikasi.');
      setTimeout(() => setNotice(''), 4000);
    } catch (e: any) {
      setError(e.message || 'Gagal mengirim konfirmasi.');
    } finally {
      setConfirming(false);
    }
  };

  const doCancel = async () => {
    if (!cancelReason.trim()) return;
    setCancelling(true);
    setError('');
    try {
      await apiFetch(`/api/orders/${id}/cancel`, {
        method: 'PUT', headers: H, body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      setCancelOpen(false);
      setCancelReason('');
      await loadOrder();
    } catch (e: any) {
      setError(e.message || 'Gagal membatalkan order.');
    } finally {
      setCancelling(false);
    }
  };

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto px-4 py-24 text-center text-gray-500">Memuat order…</div>
      </div>
    );
  }

  const s = SM[order.status] ?? [order.status, 'bg-gray-100 text-gray-700'];
  const isPending = order.status === 'pending';
  const banks = methods.filter((m) => m.kind === 'bank');
  const wallets = methods.filter((m) => m.kind === 'ewallet');
  const qris = methods.filter((m) => m.kind === 'qris');

  return (
    <div className="min-h-screen bg-gray-50">
      <style>{`
        .pay-scroll::-webkit-scrollbar{width:8px}
        .pay-scroll::-webkit-scrollbar-track{background:#eff6ff;border-radius:8px}
        .pay-scroll::-webkit-scrollbar-thumb{background:#93c5fd;border-radius:8px}
        .pay-scroll::-webkit-scrollbar-thumb:hover{background:#3b82f6}
        .pay-scroll{scrollbar-width:thin;scrollbar-color:#93c5fd #eff6ff}
      `}</style>
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <Link href="/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={14} /> Order Saya
        </Link>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{order.order_number}</h1>
            <p className="mt-1 text-sm text-gray-500">{tgl(order.created_at)}</p>
          </div>
          <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${s[1]}`}>{s[0]}</span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}
        {notice && (
          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">{notice}</div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Kolom kiri */}
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="p-6">
                <h2 className="mb-4 font-bold text-gray-900">Item Pesanan</h2>
                {(order.order_items ?? []).map((i: any) => (
                  <div key={i.id} className="flex justify-between gap-4 border-b border-gray-100 py-3 last:border-0">
                    <div>
                      <p className="font-medium text-gray-900">{i.product_name}</p>
                      <p className="mt-0.5 text-xs text-gray-500">{i.sku} · {i.quantity} × {formatRupiah(i.unit_price)}</p>
                    </div>
                    <p className="font-bold text-gray-900">{formatRupiah(i.subtotal)}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h2 className="mb-2 flex items-center gap-2 font-bold text-gray-900">
                  <MapPin size={16} className="text-blue-600" /> Alamat Pengiriman
                </h2>
                {order.addresses ? (
                  <>
                    <p className="text-sm text-gray-800">{order.addresses.recipient_name} · {order.addresses.phone}</p>
                    <p className="mt-1 text-sm text-gray-500">
                      {order.addresses.address}, {order.addresses.city}
                      {order.addresses.province ? `, ${order.addresses.province}` : ''} {order.addresses.postal_code ?? ''}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-gray-500">Alamat tidak tersedia.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h2 className="mb-2 flex items-center gap-2 font-bold text-gray-900">
                  <Truck size={16} className="text-blue-600" /> Ekspedisi
                </h2>
                <p className="text-sm text-gray-700">{order.couriers?.name ?? 'Belum ditentukan admin'}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h2 className="mb-2 flex items-center gap-2 font-bold text-gray-900">
                  <Undo2 size={16} className="text-violet-600" /> Retur & Refund
                </h2>
                <p className="text-sm text-gray-500">
                  Retur hanya dapat diajukan setelah barang diterima (status SELESAI).
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Kolom kanan */}
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <h2 className="mb-4 font-bold text-gray-900">Ringkasan</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>{formatRupiah(order.subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Ongkir</span><span>{formatRupiah(order.shipping_cost)}</span></div>
                </div>
                <div className="mt-3 flex justify-between border-t pt-3 text-lg font-bold">
                  <span>Total</span><span className="text-blue-700">{formatRupiah(order.total_amount)}</span>
                </div>
                {isPending && (
                  <button
                    onClick={() => { setCancelOpen(true); setCancelReason(''); }}
                    className="mt-4 w-full text-sm text-gray-500 underline hover:text-red-600"
                  >
                    Batalkan order ini
                  </button>
                )}
              </CardContent>
            </Card>

            {isPending && (
              <Card className="border-blue-200 shadow-sm">
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                      <Banknote size={16} />
                    </span>
                    <h2 className="font-bold text-gray-900">Cara Pembayaran</h2>
                  </div>

                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-xs text-blue-700">Transfer tepat sebesar</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="text-2xl font-extrabold text-blue-800">{formatRupiah(order.total_amount)}</p>
                      <button
                        onClick={() => copy(String(order.total_amount), 'total')}
                        className="rounded-md border border-blue-200 bg-white p-2 text-blue-600 hover:bg-blue-100"
                        title="Salin nominal"
                      >
                        {copied === 'total' ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-blue-700">
                      Cantumkan nomor order <strong>{order.order_number}</strong> pada berita transfer.
                    </p>
                  </div>

                  {methods.length === 0 && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                      <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                      <p>Admin belum menetapkan metode pembayaran. Hubungi toko untuk informasi rekening.</p>
                    </div>
                  )}

                  <div className="pay-scroll max-h-[420px] space-y-4 overflow-y-auto pr-1">
                    {banks.length > 0 && (
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-gray-500">
                          <Landmark size={12} /> TRANSFER BANK
                        </p>
                        <div className="space-y-2">
                          {banks.map((m) => (
                            <div key={m.id} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-gray-900">{m.provider}</p>
                                <button
                                  onClick={() => copy(m.account_number ?? '', m.id)}
                                  className="text-gray-400 hover:text-blue-600"
                                  title="Salin nomor rekening"
                                >
                                  {copied === m.id ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                                </button>
                              </div>
                              <p className="mt-0.5 font-mono text-base font-bold tracking-wide text-gray-900">{m.account_number}</p>
                              <p className="text-xs text-gray-500">a.n. {m.account_holder}</p>
                              {m.instructions && <p className="mt-1 text-xs italic text-gray-500">{m.instructions}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {wallets.length > 0 && (
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-gray-500">
                          <Wallet size={12} /> E-WALLET
                        </p>
                        <div className="space-y-2">
                          {wallets.map((m) => (
                            <div key={m.id} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-gray-900">{m.provider}</p>
                                <button
                                  onClick={() => copy(m.account_number ?? '', m.id)}
                                  className="text-gray-400 hover:text-blue-600"
                                  title="Salin nomor"
                                >
                                  {copied === m.id ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                                </button>
                              </div>
                              <p className="mt-0.5 font-mono text-base font-bold tracking-wide text-gray-900">{m.account_number}</p>
                              <p className="text-xs text-gray-500">a.n. {m.account_holder}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {qris.length > 0 && (
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-gray-500">
                          <QrCode size={12} /> SCAN QRIS
                        </p>
                        <div className="space-y-2">
                          {qris.map((m) => (
                            <div key={m.id} className="rounded-lg border border-gray-200 bg-white p-3 text-center">
                              <p className="mb-2 text-sm font-semibold text-gray-900">{m.provider}</p>
                              {m.image_url ? (
                                <>
                                  <img src={m.image_url} alt={`QRIS ${m.provider}`} className="mx-auto w-44 rounded border border-gray-200" />
                                  <a
                                    href={m.image_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-2 inline-block text-xs text-blue-600 underline hover:text-blue-800"
                                  >
                                    Buka gambar penuh
                                  </a>
                                </>
                              ) : (
                                <p className="text-xs text-amber-700">Gambar QRIS belum dipasang admin.</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {confirmation ? (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <ShieldCheck size={14} /> Konfirmasi pembayaran diterima
                      </p>
                      <p className="mt-1 text-xs">
                        {tgl(confirmation.confirmed_at)} — menunggu verifikasi admin. Status akan berubah menjadi DIBAYAR setelah dicek.
                      </p>
                    </div>
                  ) : (
                    <Button className="w-full" size="lg" onClick={confirmPayment} disabled={confirming || methods.length === 0}>
                      {confirming ? (<><Loader2 size={16} className="mr-2 animate-spin" />Mengirim…</>) : 'Saya Sudah Bayar'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {cancelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setCancelOpen(false)} />
          <div className="relative w-full max-w-md rounded-xl border border-gray-200 bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-red-600">Batalkan Order</h2>
              <button onClick={() => setCancelOpen(false)} className="text-gray-400 hover:text-gray-700" aria-label="Tutup">
                <X size={16} />
              </button>
            </div>
            <p className="mb-3 text-sm text-gray-600">
              Order <strong>{order.order_number}</strong> senilai <strong>{formatRupiah(order.total_amount)}</strong> akan dibatalkan.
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
              <Button variant="outline" onClick={() => setCancelOpen(false)}>Tutup</Button>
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