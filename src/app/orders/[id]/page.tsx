'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, MapPin, Truck, Undo2, Landmark, Wallet, QrCode, Copy, Check,
  Loader2, ShieldCheck, AlertTriangle, X, Banknote, Printer, MessageCircle,
  Package, CheckCircle2, ExternalLink,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { apiFetch, formatRupiah } from '@/lib/api';
import { getToken } from '@/lib/auth';

const TRACKING_URL = 'https://cekresi.com/';

const SM: Record<string, [string, string]> = {
  pending: ['MENUNGGU BAYAR', 'bg-amber-100 text-amber-800'],
  paid: ['DIBAYAR', 'bg-blue-100 text-blue-800'],
  shipped: ['DIKIRIM', 'bg-violet-100 text-violet-800'],
  delivered: ['SELESAI', 'bg-green-100 text-green-800'],
  cancelled: ['DIBATALKAN', 'bg-red-100 text-red-800'],
};

const tgl = (iso: string | Date) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
    typeof iso === 'string' ? new Date(iso) : iso,
  );

const STEPS: { key: string; label: string; icon: any }[] = [
  { key: 'paid', label: 'Dibayar', icon: Banknote },
  { key: 'shipped', label: 'Dikirim', icon: Truck },
  { key: 'delivered', label: 'Selesai', icon: CheckCircle2 },
];

const STEP_ORDER = ['pending', 'paid', 'shipped', 'delivered'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const token = typeof window !== 'undefined' ? getToken() : null;

  const [order, setOrder] = useState<any>(null);
  const [methods, setMethods] = useState<any[]>([]);
  const [confirmation, setConfirmation] = useState<any>(null);
  const [rates, setRates] = useState<any[]>([]);
  const [weightMap, setWeightMap] = useState<Record<string, number>>({});
  const [rowLoading, setRowLoading] = useState<string | null>(null);
  const [cardError, setCardError] = useState('');
  const [copied, setCopied] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [confirmReceiveOpen, setConfirmReceiveOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = () =>
    apiFetch<any>(`/api/orders/${id}`, { token })
      .then((r) => setOrder(r.order ?? r))
      .catch(() => {});

  useEffect(() => {
    if (!id || !token) return;
    loadOrder();
    apiFetch<any>('/api/payment/methods')
      .then((r) => setMethods(r.methods ?? []))
      .catch(() => setMethods([]));
    apiFetch<any>(`/api/orders/${id}/payment-confirmation`, { token })
      .then((r) => setConfirmation(r.confirmation))
      .catch(() => setConfirmation(null));
    apiFetch<any>('/api/products?page=1&limit=300')
      .then((r) => {
        const map: Record<string, number> = {};
        for (const p of r.products ?? []) map[p.id] = Number(p.weight || 0);
        setWeightMap(map);
      })
      .catch(() => {});
  }, [id, token]);

  useEffect(() => {
    if (!order?.addresses) { setRates([]); return; }
    const a = order.addresses;
    const qs = a.city_id
      ? `city_id=${a.city_id}`
      : `province=${encodeURIComponent(a.province ?? '')}&city=${encodeURIComponent(a.city ?? '')}`;
    apiFetch<any>(`/api/regions/coverage?${qs}`)
      .then((r) => setRates((r.rates ?? []).filter((x: any) => x.couriers?.is_active)))
      .catch(() => setRates([]));
  }, [order?.addresses?.city_id, order?.addresses?.city]);

  const kg = useMemo(() => {
    if (!order) return 0;
    let g = 0;
    for (const it of order.order_items ?? []) g += (weightMap[it.product_id] ?? 0) * Number(it.quantity || 1);
    return Math.max(1, Math.ceil(g / 1000));
  }, [order, weightMap]);

  const cheapestRate = rates.length
    ? rates.reduce((b: any, x: any) => (Number(x.price_per_kg) < Number(b.price_per_kg) ? x : b), rates[0])
    : null;
  const selectedRate = rates.find((rt: any) => rt.couriers?.id === order?.couriers?.id) ?? null;
  const currentInRates = rates.some((rt: any) => rt.couriers?.id === order?.couriers?.id);

  const etaDate = useMemo(() => {
    if (!order?.couriers || !order?.created_at) return null;
    const rate = rates.find((r: any) => r.couriers?.id === order.couriers.id);
    const days = rate ? Number(rate.eta_days) : 3;
    const d = new Date(order.created_at);
    d.setDate(d.getDate() + days);
    return d;
  }, [order?.couriers, order?.created_at, rates]);

  const chooseCourier = async (courierId: string) => {
    if (rowLoading || !courierId || courierId === order?.couriers?.id) return;
    setRowLoading(courierId);
    setCardError('');
    setError('');
    try {
      const r = await apiFetch<any>(`/api/orders/${id}/courier`, {
        method: 'PUT', token, body: JSON.stringify({ courier_id: courierId }),
      });
      if (r?.order) setOrder(r.order);
      else await loadOrder();
      setNotice(r?.message || 'Kurir diperbarui, ongkir dihitung ulang.');
      setTimeout(() => setNotice(''), 4000);
    } catch (e: any) {
      setCardError(e.message || 'Gagal mengganti kurir. Coba lagi.');
    } finally {
      setRowLoading(null);
    }
  };

  const confirmReceived = async () => {
    setReceiving(true);
    setError('');
    try {
      const r = await apiFetch<any>(`/api/orders/${id}/received`, {
        method: 'PUT', token, body: JSON.stringify({}),
      });
      setConfirmReceiveOpen(false);
      if (r?.order) setOrder(r.order);
      else await loadOrder();
      setNotice('Barang ditandai sebagai diterima. Terima kasih!');
      setTimeout(() => setNotice(''), 4000);
    } catch (e: any) {
      setError(e.message || 'Gagal menandai barang diterima.');
    } finally {
      setReceiving(false);
    }
  };

  const trackPackage = async () => {
    try {
      await navigator.clipboard.writeText(order.tracking_number);
      setNotice('Nomor resi tersalin — tempel (Ctrl+V) di kolom cekresi.com.');
    } catch {
      setNotice('Masukkan nomor resi di cekresi.com: ' + order.tracking_number);
    }
    setTimeout(() => setNotice(''), 5000);
    window.open(TRACKING_URL, '_blank', 'noopener');
  };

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

  const copyResi = async () => {
    try {
      await navigator.clipboard.writeText(order.tracking_number);
      setCopied('resi');
      setNotice('Nomor resi tersalin ke clipboard.');
      setTimeout(() => setCopied((c) => (c === 'resi' ? '' : c)), 1600);
      setTimeout(() => setNotice(''), 3000);
    } catch {
      setNotice('Browser menolak akses clipboard. Salin manual: ' + order.tracking_number);
      setTimeout(() => setNotice(''), 4000);
    }
  };

  const confirmPayment = async () => {
    setConfirming(true);
    setError('');
    try {
      const r = await apiFetch<any>(`/api/orders/${id}/confirm-payment`, {
        method: 'POST', token, body: JSON.stringify({}),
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
        method: 'PUT', token, body: JSON.stringify({ reason: cancelReason.trim() }),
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

  // ✅ FIX: buka halaman print khusus (tanpa navbar/footer) di tab baru
  const printInvoice = () => window.open(`/orders/${id}/print`, '_blank');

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
  const isShipped = order.status === 'shipped';
  const isDelivered = order.status === 'delivered';
  const isCancelled = order.status === 'cancelled';
  const banks = methods.filter((m) => m.kind === 'bank');
  const wallets = methods.filter((m) => m.kind === 'ewallet');
  const qris = methods.filter((m) => m.kind === 'qris');

  const currentStepIdx = STEP_ORDER.indexOf(order.status);
  const currentStep = order.status === 'cancelled' ? -1 : currentStepIdx;

  return (
    <div className="min-h-screen bg-gray-50">
      <style>{`
        .pay-scroll::-webkit-scrollbar{width:8px}
        .pay-scroll::-webkit-scrollbar-track{background:#eff6ff;border-radius:8px}
        .pay-scroll::-webkit-scrollbar-thumb{background:#93c5fd;border-radius:8px}
        .pay-scroll::-webkit-scrollbar-thumb:hover{background:#3b82f6}
        .pay-scroll{scrollbar-width:thin;scrollbar-color:#93c5fd #eff6ff}
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
        }
      `}</style>
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <Link href="/orders" className="mb-4 no-print inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={14} /> Order Saya
        </Link>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{order.order_number}</h1>
            <p className="mt-1 text-sm text-gray-500">{tgl(order.created_at)}</p>
          </div>
          <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${s[1]}`}>{s[0]}</span>
        </div>

        {error && <div className="no-print mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div className="no-print mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">{notice}</div>}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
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

            {isPending && rates.length > 0 && (
              <Card className="no-print border-gray-200 shadow-sm">
                <CardContent className="space-y-3 p-6">
                  <h2 className="flex items-center gap-2 font-bold text-gray-900">
                    <Truck size={16} className="text-blue-600" /> Pilih Kurir
                  </h2>
                  <p className="text-xs text-gray-500">
                    Kurir yang melayani {order.addresses?.city ?? 'kota Anda'}. Ongkir & total dihitung ulang otomatis saat pilihan berubah. Berat paket {kg} kg.
                  </p>

                  <div className="relative">
                    <select
                      className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 pr-9 text-sm font-medium text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                      value={order.couriers?.id ?? ''}
                      disabled={!!rowLoading}
                      onChange={(e) => chooseCourier(e.target.value)}
                    >
                      {!order.couriers?.id && <option value="" disabled>Pilih kurir…</option>}
                      {!currentInRates && order.couriers?.id && (
                        <option value={order.couriers.id}>{order.couriers?.name ?? 'Kurir saat ini'} (kurir lama)</option>
                      )}
                      {rates.map((rt: any) => (
                        <option key={rt.id} value={rt.couriers?.id}>
                          {rt.couriers?.name} · {formatRupiah(rt.price_per_kg)}/kg · {rt.eta_days} hari · ongkir {formatRupiah(kg * Number(rt.price_per_kg))}
                          {cheapestRate && rt.couriers?.id === cheapestRate.couriers?.id ? ' (termurah)' : ''}
                        </option>
                      ))}
                    </select>
                    {rowLoading ? (
                      <Loader2 size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-blue-600" />
                    ) : (
                      <Truck size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    )}
                  </div>

                  {selectedRate && (
                    <p className="text-xs text-gray-500">
                      Ongkir saat ini <strong className="text-gray-800">{formatRupiah(order.shipping_cost)}</strong> · estimasi tiba {selectedRate.eta_days} hari.
                      {cheapestRate && selectedRate.courier?.id !== cheapestRate.courier?.id && (
                        <> Paling hemat: <strong className="text-green-700">{cheapestRate.courier?.name}</strong> ({formatRupiah(kg * Number(cheapestRate.price_per_kg))}).</>
                      )}
                    </p>
                  )}

                  {cardError && (
                    <p className="flex items-start gap-1.5 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">
                      <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {cardError}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {!isPending && order.couriers && (
              <Card className="border-gray-200 shadow-sm">
                <CardContent className="p-6">
                  <h2 className="mb-3 flex items-center gap-2 font-bold text-gray-900">
                    <Truck size={16} className="text-blue-600" /> Info Pengiriman
                  </h2>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Kurir</span>
                      <span className="font-semibold text-gray-900">{order.couriers.name}</span>
                    </div>
                    {selectedRate && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tarif</span>
                        <span className="text-gray-900">{formatRupiah(selectedRate.price_per_kg)}/kg</span>
                      </div>
                    )}
                    {order.tracking_number && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Nomor Resi</span>
                        <button
                          onClick={copyResi}
                          className="group inline-flex items-center gap-1.5 font-mono font-bold text-violet-700 transition hover:text-blue-700"
                          title="Klik untuk salin nomor resi"
                        >
                          {order.tracking_number}
                          {copied === 'resi' ? (
                            <Check size={13} className="text-green-600" />
                          ) : (
                            <Copy size={13} className="text-gray-400 transition group-hover:text-blue-600" />
                          )}
                        </button>
                      </div>
                    )}
                    {etaDate && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Estimasi tiba</span>
                        <span className="font-semibold text-blue-700">{tgl(etaDate)}</span>
                      </div>
                    )}
                    {order.tracking_number && (
                      <Button className="mt-2 w-full" variant="outline" size="sm" onClick={trackPackage}>
                        <ExternalLink size={13} className="mr-1.5" /> Lacak Paket
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardContent className="p-6">
                <h2 className="mb-2 flex items-center gap-2 font-bold text-gray-900">
                  <Undo2 size={16} className="text-violet-600" /> Retur & Refund
                </h2>
                {isDelivered ? (
                  <div>
                    <p className="text-sm text-gray-700">Barang sudah diterima. Anda dapat mengajukan retur bila ada masalah.</p>
                    <Button className="mt-3" variant="outline" onClick={() => {
                      setNotice('Fitur pengajuan retur sedang dalam pengembangan. Silakan hubungi admin via WhatsApp.');
                      setTimeout(() => setNotice(''), 5000);
                    }}>
                      <Undo2 size={14} className="mr-2" /> Ajukan Retur
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Retur hanya dapat diajukan setelah barang diterima (status SELESAI).</p>
                )}
              </CardContent>
            </Card>
          </div>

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
                    className="no-print mt-4 w-full text-sm text-gray-500 underline hover:text-red-600"
                  >
                    Batalkan order ini
                  </button>
                )}
              </CardContent>
            </Card>

            {!isPending && (
              <Card className="border-gray-200 shadow-sm">
                <CardContent className="p-6">
                  <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-900">
                    <Package size={16} className="text-blue-600" /> Status Order
                  </h2>
                  <div className="space-y-3">
                    {STEPS.map((step, idx) => {
                      const passed = currentStep > idx;
                      const active = currentStep === idx;
                      const Icon = step.icon;
                      return (
                        <div key={step.key} className="flex items-start gap-3">
                          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                            passed ? 'bg-green-500 text-white' : active ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-400'
                          }`}>
                            {passed ? <Check size={14} /> : <Icon size={14} />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-semibold ${passed || active ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</p>
                            {passed && step.key === 'paid' && confirmation && (
                              <p className="text-xs text-gray-500">{tgl(confirmation.confirmed_at)}</p>
                            )}
                            {active && step.key === 'paid' && confirmation && (
                              <p className="text-xs text-gray-500">{tgl(confirmation.confirmed_at)}</p>
                            )}
                            {active && step.key === 'shipped' && etaDate && (
                              <p className="text-xs text-violet-600">Estimasi tiba {tgl(etaDate)}</p>
                            )}
                            {active && step.key === 'delivered' && (
                              <p className="text-xs text-green-600">Barang diterima</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {isCancelled && (
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-500 text-white">
                          <X size={14} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-red-700">Dibatalkan</p>
                          <p className="text-xs text-gray-500">Order tidak dilanjutkan</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {isShipped && (
              <Card className="border-green-200 bg-green-50 shadow-sm no-print">
                <CardContent className="p-6">
                  <h2 className="mb-2 flex items-center gap-2 font-bold text-green-900">
                    <CheckCircle2 size={16} /> Paket Dalam Perjalanan
                  </h2>
                  <p className="mb-3 text-sm text-green-800">
                    Paket Anda sedang dalam pengiriman. Setelah barang sampai, silakan tekan tombol di bawah untuk menandai order sebagai selesai.
                  </p>
                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                    onClick={() => setConfirmReceiveOpen(true)}
                    disabled={receiving}
                  >
                    {receiving ? (<><Loader2 size={16} className="mr-2 animate-spin" />Memproses…</>) : 'Selesai'}
                  </Button>
                  <p className="mt-2 text-xs text-green-700">
                    Dengan menekan tombol ini, Anda mengonfirmasi bahwa barang telah diterima dalam kondisi baik.
                  </p>
                </CardContent>
              </Card>
            )}

            {!isPending && (
              <Card className="border-gray-200 shadow-sm no-print">
                <CardContent className="space-y-2 p-6">
                  <Button className="w-full" variant="outline" onClick={printInvoice}>
                    <Printer size={14} className="mr-2" /> Cetak Invoice
                  </Button>
                  <Button className="w-full" variant="outline" asChild>
                    <Link href="/" target="_blank">
                      <MessageCircle size={14} className="mr-2" /> Hubungi Admin
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            {isPending && (
              <Card className="no-print border-blue-200 shadow-sm">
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

                  <div className="pay-scroll max-h-[380px] space-y-4 overflow-y-auto pr-1">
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
                                <button onClick={() => copy(m.account_number ?? '', m.id)} className="text-gray-400 hover:text-blue-600" title="Salin nomor rekening">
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
                                <button onClick={() => copy(m.account_number ?? '', m.id)} className="text-gray-400 hover:text-blue-600" title="Salin nomor">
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
                                <img src={m.image_url} alt={`QRIS ${m.provider}`} className="mx-auto w-44 rounded border border-gray-200" />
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
                        {tgl(confirmation.confirmed_at)} — menunggu verifikasi admin. Status menjadi DIBAYAR setelah dicek.
                      </p>
                    </div>
                  ) : (
                    <Button
                      className="w-full bg-blue-600 text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)] transition hover:bg-blue-500 active:bg-blue-700"
                      size="lg"
                      onClick={confirmPayment}
                      disabled={confirming || methods.length === 0}
                    >
                      {confirming ? (<><Loader2 size={16} className="mr-2 animate-spin" />Mengirim…</>) : 'Saya Sudah Bayar'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {confirmReceiveOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => !receiving && setConfirmReceiveOpen(false)} />
          <div className="relative w-full max-w-md rounded-xl border border-gray-200 bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-green-700">Konfirmasi Penerimaan</h2>
              <button onClick={() => !receiving && setConfirmReceiveOpen(false)} className="text-gray-400 hover:text-gray-700" aria-label="Tutup">
                <X size={16} />
              </button>
            </div>
            <p className="mb-1 text-sm text-gray-700">
              Konfirmasi bahwa paket <strong>{order.order_number}</strong> sudah diterima dalam kondisi baik?
            </p>
            <p className="mb-4 text-xs text-gray-500">
              Status order akan berubah menjadi <strong>SELESAI</strong>. Setelah ini, Anda dapat mengajukan retur bila ada masalah.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmReceiveOpen(false)} disabled={receiving}>Batal</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600" onClick={confirmReceived} disabled={receiving}>
                {receiving ? (<><Loader2 size={16} className="mr-2 animate-spin" />Memproses…</>) : 'Ya, Paket Sudah Diterima'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {cancelOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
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