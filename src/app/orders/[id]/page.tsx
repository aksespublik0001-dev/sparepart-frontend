'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, MapPin, Truck, Undo2, Landmark, Wallet, QrCode, Copy, Check,
  Loader2, ShieldCheck, AlertTriangle, X, Banknote, Printer, MessageCircle,
  Package, CheckCircle2, ExternalLink, Info, Clock,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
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

const RM: Record<string, [string, string]> = {
  requested: ['DIAJUKAN', 'bg-amber-100 text-amber-800'],
  approved: ['DISETUJUI', 'bg-blue-100 text-blue-800'],
  refunded: ['DANA DIKIRIM', 'bg-green-100 text-green-800'],
  rejected: ['DITOLAK', 'bg-red-100 text-red-800'],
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
  const [existingReturn, setExistingReturn] = useState<any>(null);

  const loadOrder = () =>
    apiFetch<any>(`/api/orders/${id}`, { token })
      .then((r) => setOrder(r.order ?? r))
      .catch(() => {});

  useEffect(() => {
    if (!id || !token) return;
    Promise.all([
      loadOrder(),
      apiFetch<any>('/api/payment/methods').then((r) => setMethods(r.methods ?? [])).catch(() => setMethods([])),
      apiFetch<any>(`/api/orders/${id}/payment-confirmation`, { token }).then((r) => setConfirmation(r.confirmation)).catch(() => setConfirmation(null)),
      apiFetch<any>('/api/products?page=1&limit=300').then((r) => {
        const map: Record<string, number> = {};
        for (const p of r.products ?? []) map[p.id] = Number(p.weight || 0);
        setWeightMap(map);
      }).catch(() => {}),
      apiFetch<any>(`/api/returns/check/${id}`, { token }).then((r) => setExistingReturn(r.return)).catch(() => setExistingReturn(null)),
    ]).finally(() => {});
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

  const printInvoice = () => window.open(`/orders/${id}/print`, '_blank');

  // Pintasan chat: buka widget + pre-fill konteks order
  const openChatAboutOrder = () => {
    if (!order) return;
    const items = (order.order_items ?? []).slice(0, 3).map((i: any) => i.product_name).join(', ');
    const more = (order.order_items ?? []).length > 3 ? ` +${(order.order_items ?? []).length - 3} lainnya` : '';
    const statusLabel = SM[order.status]?.[0] ?? order.status;
    const text = `Halo admin, saya mau tanya tentang order ${order.order_number} (${items}${more}, ${formatRupiah(order.total_amount)}, status ${statusLabel}). `;
    window.dispatchEvent(new CustomEvent('open-chat', { detail: { text } }));
  };

  // ===== GUARD: BELUM LOGIN → minta login (bukan stuck "Memuat order…") =====
  if (!token) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto max-w-md px-4 py-24">
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <AlertTriangle size={32} />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-gray-900">Silakan Login</h1>
            <p className="mt-2 text-sm text-gray-600">
              Anda harus masuk untuk melihat detail order ini.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Button variant="outline" asChild>
                <Link href="/">Kembali ke Beranda</Link>
              </Button>
              <Button className="bg-blue-600 text-white hover:bg-blue-700" asChild>
                <Link href="/login">Masuk</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        .section-divider{height:1px;background:linear-gradient(to right,transparent,#e5e7eb,transparent);margin:20px 0}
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

        {/* HEADER */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{order.order_number}</h1>
            <p className="mt-1 text-sm text-gray-500">{tgl(order.created_at)}</p>
          </div>
          <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${s[1]}`}>{s[0]}</span>
        </div>

        {error && <div className="no-print mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div className="no-print mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">{notice}</div>}

        {/* ===== TIMELINE HORIZONTAL (FULL WIDTH, DI ATAS) ===== */}
        {!isPending && !isCancelled && (
          <div className="mb-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 bg-gradient-to-r from-blue-50 to-white p-4">
              <h2 className="flex items-center gap-2 font-bold text-gray-900">
                <Package size={16} className="text-blue-600" /> Status Order
              </h2>
            </div>
            <div className="p-6">
              <div className="flex items-start justify-between">
                {STEPS.map((step, idx) => {
                  const passed = currentStep > idx;
                  const active = currentStep === idx;
                  const Icon = step.icon;
                  return (
                    <div key={step.key} className="flex flex-1 items-start">
                      <div className="flex flex-col items-center">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                          passed ? 'bg-green-500 text-white shadow-lg shadow-green-200'
                          : active ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 ring-4 ring-blue-100'
                          : 'bg-gray-200 text-gray-400'
                        }`}>
                          {passed ? <Check size={20} /> : <Icon size={20} />}
                        </div>
                        <p className={`mt-2 text-sm font-bold ${passed || active ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</p>
                        {passed && step.key === 'paid' && confirmation && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                            <Clock size={10} /> {tgl(confirmation.confirmed_at)}
                          </p>
                        )}
                        {active && step.key === 'paid' && confirmation && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-blue-600">
                            <Clock size={10} /> {tgl(confirmation.confirmed_at)}
                          </p>
                        )}
                        {active && step.key === 'shipped' && etaDate && (
                          <p className="mt-1 text-xs text-violet-600">ETA {tgl(etaDate)}</p>
                        )}
                        {active && step.key === 'delivered' && (
                          <p className="mt-1 text-xs text-green-600">Diterima</p>
                        )}
                      </div>
                      {idx < STEPS.length - 1 && (
                        <div className={`mt-6 h-0.5 flex-1 ${passed ? 'bg-green-500' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="mb-6 overflow-hidden rounded-2xl border border-red-200 bg-red-50 shadow-sm">
            <div className="p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-500 text-white">
                  <X size={20} />
                </div>
                <div>
                  <p className="text-lg font-bold text-red-700">Order Dibatalkan</p>
                  <p className="mt-1 text-sm text-red-600">Order ini tidak dilanjutkan.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== GRID: ITEM (KIRI) + RINGKASAN (KANAN) ===== */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* KOLOM KIRI: STORY CARD */}
          <div className="lg:col-span-2">
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              
              {/* SECTION: ITEM PESANAN */}
              <div className="border-l-4 border-blue-500 p-6">
                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                  <Package size={18} className="text-blue-600" /> Item Pesanan
                </h2>
                <div className="section-divider" />
                {(order.order_items ?? []).map((i: any) => (
                  <div key={i.id} className="flex justify-between gap-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900">{i.product_name}</p>
                      <p className="mt-0.5 text-xs text-gray-500">{i.sku} · {i.quantity} × {formatRupiah(i.unit_price)}</p>
                    </div>
                    <p className="shrink-0 font-bold text-gray-900">{formatRupiah(i.subtotal)}</p>
                  </div>
                ))}
              </div>

              {/* SECTION: ALAMAT */}
              <div className="border-t border-gray-100 border-l-4 border-l-green-500 p-6">
                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                  <MapPin size={18} className="text-green-600" /> Alamat Pengiriman
                </h2>
                <div className="section-divider" />
                {order.addresses ? (
                  <>
                    <p className="text-base font-semibold text-gray-900">{order.addresses.recipient_name}</p>
                    <p className="mt-1 text-sm text-gray-600">{order.addresses.phone}</p>
                    <p className="mt-2 text-sm text-gray-700">
                      {order.addresses.address}, {order.addresses.city}
                      {order.addresses.province ? `, ${order.addresses.province}` : ''} {order.addresses.postal_code ?? ''}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-gray-500">Alamat tidak tersedia.</p>
                )}
              </div>

              {/* SECTION: PENGIRIMAN */}
              {!isPending && order.couriers && (
                <div className="border-t border-gray-100 border-l-4 border-l-violet-500 p-6">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                    <Truck size={18} className="text-violet-600" /> Info Pengiriman
                  </h2>
                  <div className="section-divider" />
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
                        <span className="font-semibold text-violet-700">{tgl(etaDate)}</span>
                      </div>
                    )}
                    {order.tracking_number && (
                      <Button className="mt-3 w-full" variant="outline" size="sm" onClick={trackPackage}>
                        <ExternalLink size={13} className="mr-1.5" /> Lacak Paket
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* SECTION: PILIH KURIR (pending) */}
              {isPending && rates.length > 0 && (
                <div className="border-t border-gray-100 border-l-4 border-l-violet-500 p-6 no-print">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                    <Truck size={18} className="text-violet-600" /> Pilih Kurir
                  </h2>
                  <div className="section-divider" />
                  <p className="mb-3 text-xs text-gray-500">
                    Kurir yang melayani {order.addresses?.city ?? 'kota Anda'}. Berat paket {kg} kg.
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
                          {cheapestRate && rt.courier?.id === cheapestRate.courier?.id ? ' (termurah)' : ''}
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
                    <p className="mt-2 text-xs text-gray-500">
                      Ongkir saat ini <strong className="text-gray-800">{formatRupiah(order.shipping_cost)}</strong> · estimasi tiba {selectedRate.eta_days} hari.
                      {cheapestRate && selectedRate.courier?.id !== cheapestRate.courier?.id && (
                        <> Paling hemat: <strong className="text-green-700">{cheapestRate.courier?.name}</strong> ({formatRupiah(kg * Number(cheapestRate.price_per_kg))}).</>
                      )}
                    </p>
                  )}

                  {cardError && (
                    <p className="mt-3 flex items-start gap-1.5 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">
                      <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {cardError}
                    </p>
                  )}
                </div>
              )}

              {/* SECTION: RETUR (jika ada) */}
              {existingReturn && (
                <div className="border-t border-gray-100 border-l-4 border-l-orange-500 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                      <Undo2 size={18} className="text-orange-600" /> Status Retur & Refund
                    </h2>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${RM[existingReturn.status]?.[1] ?? 'bg-gray-100 text-gray-700'}`}>
                      {RM[existingReturn.status]?.[0] ?? existingReturn.status}
                    </span>
                  </div>
                  <div className="section-divider" />
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Diajukan</span>
                      <span className="font-medium text-gray-900">{tgl(existingReturn.created_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Alasan</span>
                      <span className="text-right font-medium text-gray-900" style={{ maxWidth: '60%' }}>{existingReturn.reason}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Nominal refund</span>
                      <span className="font-bold text-blue-700">{formatRupiah(existingReturn.refund_amount)}</span>
                    </div>
                    {existingReturn.notes && (
                      <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
                        <p className="text-xs font-semibold text-blue-800">Catatan Admin</p>
                        <p className="mt-1 text-sm text-blue-900">{existingReturn.notes}</p>
                      </div>
                    )}
                    {existingReturn.status === 'rejected' && (
                      <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                        Pengajuan ditolak. Silakan hubungi admin untuk penjelasan lebih lanjut.
                      </div>
                    )}
                  </div>
                  <Button className="mt-4 w-full" variant="outline" asChild>
                    <Link href={`/orders/${id}/return`}>
                      <Info size={14} className="mr-2" /> Lihat Detail Pengajuan Retur
                    </Link>
                  </Button>
                </div>
              )}

              {/* SECTION: RETUR (belum ada, order delivered) */}
              {!existingReturn && isDelivered && (
                <div className="border-t border-gray-100 border-l-4 border-l-orange-500 p-6">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                    <Undo2 size={18} className="text-orange-600" /> Retur & Refund
                  </h2>
                  <div className="section-divider" />
                  <p className="text-sm text-gray-700">Barang sudah diterima. Anda dapat mengajukan retur bila ada masalah.</p>
                  <Button className="mt-3" variant="outline" asChild>
                    <Link href={`/orders/${id}/return`}>
                      <Undo2 size={14} className="mr-2" /> Ajukan Retur
                    </Link>
                  </Button>
                </div>
              )}

              {/* SECTION: KONFIRMASI TERIMA (shipped) */}
              {isShipped && (
                <div className="border-t border-gray-100 border-l-4 border-l-green-500 p-6 no-print">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600">
                      <CheckCircle2 size={24} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-green-900">Paket Dalam Perjalanan</h2>
                      <p className="text-sm text-green-700">Tekan tombol di bawah saat barang sudah diterima.</p>
                    </div>
                  </div>
                  <Button
                    className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                    onClick={() => setConfirmReceiveOpen(true)}
                    disabled={receiving}
                  >
                    {receiving ? (<><Loader2 size={16} className="mr-2 animate-spin" />Memproses…</>) : 'Konfirmasi Barang Diterima'}
                  </Button>
                </div>
              )}
            </div>

            {/* CARD PEMBAYARAN (full width, khusus pending) */}
            {isPending && (
              <div className="mt-6 overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white shadow-sm no-print">
                <div className="p-6">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
                      <Banknote size={18} />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">Cara Pembayaran</h2>
                      <p className="text-xs text-gray-500">Transfer tepat sesuai nominal di bawah</p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl bg-blue-600 p-4 text-white shadow-lg">
                    <p className="text-xs text-blue-100">Total yang harus ditransfer</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="text-3xl font-extrabold tracking-tight">{formatRupiah(order.total_amount)}</p>
                      <button
                        onClick={() => copy(String(order.total_amount), 'total')}
                        className="rounded-md bg-white/20 p-2 text-white transition hover:bg-white/30"
                        title="Salin nominal"
                      >
                        {copied === 'total' ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-blue-100">
                      Cantumkan nomor order <strong className="text-white">{order.order_number}</strong> pada berita transfer.
                    </p>
                  </div>

                  {methods.length === 0 && (
                    <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                      <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                      <p>Admin belum menetapkan metode pembayaran. Hubungi toko untuk informasi rekening.</p>
                    </div>
                  )}

                  <div className="pay-scroll mt-4 max-h-[380px] space-y-4 overflow-y-auto pr-1">
                    {banks.length > 0 && (
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-gray-500">
                          <Landmark size={12} /> TRANSFER BANK
                        </p>
                        <div className="space-y-2">
                          {banks.map((m) => (
                            <div key={m.id} className="rounded-lg border border-gray-200 bg-white p-3">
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
                            <div key={m.id} className="rounded-lg border border-gray-200 bg-white p-3">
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
                    <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <ShieldCheck size={14} /> Konfirmasi pembayaran diterima
                      </p>
                      <p className="mt-1 text-xs">
                        {tgl(confirmation.confirmed_at)} — menunggu verifikasi admin. Status menjadi DIBAYAR setelah dicek.
                      </p>
                    </div>
                  ) : (
                    <Button
                      className="mt-4 w-full bg-blue-600 text-white shadow-lg transition hover:bg-blue-500 active:bg-blue-700"
                      size="lg"
                      onClick={confirmPayment}
                      disabled={confirming || methods.length === 0}
                    >
                      {confirming ? (<><Loader2 size={16} className="mr-2 animate-spin" />Mengirim…</>) : 'Saya Sudah Bayar'}
                    </Button>
                  )}

                  {isPending && (
                    <button
                      onClick={() => { setCancelOpen(true); setCancelReason(''); }}
                      className="mt-4 w-full text-center text-sm text-gray-500 underline hover:text-red-600"
                    >
                      Batalkan order ini
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ===== KOLOM KANAN: SIDEBAR ===== */}
          <div className="space-y-6">
            {/* RINGKASAN PEMBAYARAN (DI ATAS, SEJAJAR DENGAN ITEM) */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:sticky lg:top-20">
              <div className="border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white p-4">
                <h2 className="flex items-center gap-2 font-bold text-gray-900">
                  <Wallet size={16} className="text-gray-600" /> Ringkasan Pembayaran
                </h2>
              </div>
              <div className="p-5">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span className="text-gray-900">{formatRupiah(order.subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Ongkir</span><span className="text-gray-900">{formatRupiah(order.shipping_cost)}</span></div>
                </div>
                <div className="mt-3 flex justify-between border-t border-dashed border-gray-200 pt-3">
                  <span className="text-base font-bold text-gray-900">Total</span>
                  <span className="text-xl font-extrabold text-blue-700">{formatRupiah(order.total_amount)}</span>
                </div>
              </div>
            </div>

            {/* AKSI */}
            {!isPending && (
              <div className="space-y-2 no-print">
                <Button className="w-full" variant="outline" onClick={printInvoice}>
                  <Printer size={14} className="mr-2" /> Cetak Invoice
                </Button>
                <Button className="w-full" variant="outline" onClick={openChatAboutOrder}>
                  <MessageCircle size={14} className="mr-2" /> Tanya Admin tentang Order Ini
                </Button>
              </div>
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