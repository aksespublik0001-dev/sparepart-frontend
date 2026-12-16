'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Loader2, MapPin, Minus, Plus, ShoppingCart, Trash2, Truck, Wrench, Eraser, AlertTriangle, X,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { apiFetch, API_BASE, formatRupiah } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { cartTotals, clearCart, removeFromCart, updateQuantity, useCart } from '@/lib/cart';

export default function CartPage() {
  const router = useRouter();
  const token = typeof window !== 'undefined' ? getToken() : null;
  const cart = useCart();

  const [address, setAddress] = useState<any>(null);
  const [rates, setRates] = useState<any[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);
  const [courierId, setCourierId] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [productImages, setProductImages] = useState<Record<string, string>>({});
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const totals = useMemo(() => cartTotals(cart), [cart]);
  const kg = Math.max(1, Math.ceil(totals.totalWeight / 1000));

  // Fetch product images
  useEffect(() => {
    if (cart.length === 0) return;
    const ids = cart.map((i) => i.product_id).join(',');
    apiFetch<any>(`/api/products?ids=${ids}`)
      .then((r) => {
        const list = Array.isArray(r) ? r : r.products ?? [];
        const map: Record<string, string> = {};
        list.forEach((p: any) => {
          if (p.image_url) map[p.id] = p.image_url;
        });
        setProductImages(map);
      })
      .catch(() => {});
  }, [cart]);

  useEffect(() => {
    if (!token) return;
    apiFetch<any>('/api/addresses', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        const list = r.addresses ?? r ?? [];
        setAddress(list.find((a: any) => a.is_default) ?? list[0] ?? null);
      })
      .catch(() => setAddress(null));
  }, [token]);

  useEffect(() => {
    if (!address) { setRates([]); return; }
    const qs = address.city_id
      ? `city_id=${address.city_id}`
      : `province=${encodeURIComponent(address.province ?? '')}&city=${encodeURIComponent(address.city ?? '')}`;
    apiFetch<any>(`/api/regions/coverage?${qs}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => setRates((r.rates ?? []).filter((x: any) => x.couriers?.is_active)))
      .catch(() => setRates([]));
  }, [address, token]);

  const cheapest = rates.length
    ? rates.reduce((b: any, x: any) => (Number(x.price_per_kg) < Number(b.price_per_kg) ? x : b), rates[0])
    : null;
  const selectedRate = rates.find((r: any) => r.couriers?.id === courierId) ?? cheapest ?? null;

  useEffect(() => {
    if (!rates.length) { setCourierId(''); return; }
    if (!rates.some((r: any) => r.couriers?.id === courierId)) {
      setCourierId(cheapest?.couriers?.id ?? '');
    }
  }, [rates, courierId, cheapest]);

  const ongkir = selectedRate ? kg * Number(selectedRate.price_per_kg) : 0;
  const total = totals.subtotal + ongkir;

  const handleCheckout = async () => {
    if (!token || !address || !selectedRate || cart.length === 0) return;
    setPlacing(true);
    setError('');
    try {
      const r = await apiFetch<any>('/api/checkout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          address_id: address.id,
          courier_id: selectedRate.couriers.id,
          items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        }),
      });
      const orderId = r?.order?.id ?? r?.order_id ?? r?.id;
      clearCart();
      router.push(`/orders/${orderId}`);
    } catch (e: any) {
      setError(e.message || 'Gagal membuat order. Coba lagi.');
      setPlacing(false);
    }
  };

  const getImageUrl = (productId: string) => {
    const url = productImages[productId];
    if (!url) return null;
    return url.startsWith('http') ? url : `${API_BASE}${url}`;
  };

  const handleClearCart = () => {
    clearCart();
    setShowClearConfirm(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* TOMBOL BACK — SERAGAM DENGAN /orders & /about */}
        <Link href="/" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={14} /> Kembali
        </Link>

        <div className="mb-6 flex items-baseline gap-3">
          <h1 className="text-3xl font-bold text-gray-900">Keranjang Belanja</h1>
          <span className="text-sm text-gray-500">({totals.itemCount} item)</span>
        </div>

        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {cart.length === 0 ? (
          <Card>
            <CardContent className="py-20 text-center">
              <ShoppingCart size={44} className="mx-auto mb-3 text-gray-300" />
              <p className="text-gray-600">Keranjangmu masih kosong.</p>
              <Link href="/" className="mt-2 inline-block font-semibold text-blue-600 hover:underline">
                Mulai belanja
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <Card>
                <CardContent className="divide-y divide-gray-100 p-6">
                  {cart.map((i) => {
                    const imgUrl = getImageUrl(i.product_id);
                    return (
                      <div key={i.product_id} className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0">
                        {/* Gambar produk */}
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={i.product_name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).parentElement!.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-gray-300"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
                              }}
                            />
                          ) : (
                            <Wrench size={26} className="text-gray-300" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900">{i.product_name}</p>
                          <p className="mt-0.5 text-xs text-gray-500">Part: <span className="font-mono">{i.sku}</span></p>
                          <p className="mt-0.5 text-xs text-gray-500">{formatRupiah(i.price)} × {i.quantity}</p>
                        </div>
                        <div className="flex items-center rounded-md border border-gray-200">
                          <button
                            type="button"
                            aria-label="Kurangi"
                            onClick={() => updateQuantity(i.product_id, i.quantity - 1)}
                            className="flex h-8 w-8 items-center justify-center text-gray-600 hover:bg-gray-100"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold tabular-nums">{i.quantity}</span>
                          <button
                            type="button"
                            aria-label="Tambah"
                            onClick={() => updateQuantity(i.product_id, i.quantity + 1)}
                            className="flex h-8 w-8 items-center justify-center text-gray-600 hover:bg-gray-100"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <p className="w-28 text-right font-bold tabular-nums text-gray-900">
                          {formatRupiah(i.price * i.quantity)}
                        </p>
                        <button
                          type="button"
                          aria-label={`Hapus ${i.product_name}`}
                          onClick={() => removeFromCart(i.product_id)}
                          className="rounded-md p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-6">
                  <h2 className="flex items-center gap-2 font-bold text-gray-900">
                    <Truck size={16} className="text-blue-600" /> Kurir Pengiriman ke {address?.city ?? 'kota Anda'}
                  </h2>
                  <p className="text-xs font-bold tracking-wider text-gray-500">PILIH KURIR</p>
                  <div className="relative">
                    <select
                      className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 pr-9 text-sm font-medium text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      value={courierId}
                      onChange={(e) => setCourierId(e.target.value)}
                    >
                      {loadingRates && <option value="">Memuat kurir…</option>}
                      {!loadingRates && rates.length === 0 && <option value="" disabled>Tidak ada kurir untuk kota ini</option>}
                      {rates.map((rt: any) => (
                        <option key={rt.id} value={rt.courier?.id}>
                          {rt.courier?.name} · {formatRupiah(rt.price_per_kg)}/kg · {rt.eta_days} hari · ongkir {formatRupiah(kg * Number(rt.price_per_kg))}
                          {cheapest && rt.courier?.id === cheapest.couriers?.id ? ' (termurah)' : ''}
                        </option>
                      ))}
                    </select>
                    <Truck size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  </div>
                  {selectedRate && (
                    <p className="text-xs text-gray-500">
                      Berat paket {totals.totalWeight}g dibulatkan {kg} kg → ongkir{' '}
                      <strong className="text-gray-800">{formatRupiah(ongkir)}</strong> · estimasi tiba {selectedRate.eta_days} hari.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Action bar: Lanjut belanja + Kosongkan keranjang */}
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 hover:text-blue-600"
                  >
                    <ArrowLeft size={14} /> Lanjut belanja
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(true)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <Eraser size={14} /> Kosongkan keranjang
                  </button>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card className="lg:sticky lg:top-24">
                <CardContent className="space-y-4 p-6">
                  <h2 className="text-lg font-bold text-gray-900">Ringkasan Pesanan</h2>

                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wider text-gray-500">
                      <MapPin size={12} className="text-blue-600" /> DIKIRIM KE
                    </p>
                    {address ? (
                      <>
                        <p className="text-sm font-semibold text-gray-900">{address.recipient_name}</p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {address.address}, {address.city}
                          {address.province ? `, ${address.province}` : ''}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-gray-500">
                        Alamat belum ada.{' '}
                        <Link href="/profile" className="font-semibold text-blue-600 hover:underline">Tambah di profil</Link>
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wider text-gray-500">
                      <Truck size={12} className="text-blue-600" /> KURIR DIPILIH
                    </p>
                    {selectedRate ? (
                      <>
                        <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                          {selectedRate.couriers?.name}
                          {cheapest && selectedRate.couriers?.id === cheapest.couriers?.id && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">
                              TERMURAH
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {formatRupiah(selectedRate.price_per_kg)}/kg · {selectedRate.eta_days} hari · {kg} kg
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-gray-500">Kurir belum tersedia untuk kota ini.</p>
                    )}
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span className="tabular-nums">{formatRupiah(totals.subtotal)}</span></div>
                    <div className="flex justify-between"><span className="text-gray-600">Ongkir</span><span className="tabular-nums">{formatRupiah(ongkir)}</span></div>
                    <div className="flex justify-between text-xs text-gray-400"><span>Total Berat</span><span className="tabular-nums">{totals.totalWeight}g</span></div>
                  </div>

                  <div className="flex justify-between border-t pt-3 text-lg font-bold">
                    <span>Total</span>
                    <span className="tabular-nums text-blue-700">{formatRupiah(total)}</span>
                  </div>

                  {!token ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                      <Link href="/login" className="font-semibold hover:underline">Masuk</Link> dulu untuk membuat order.
                    </div>
                  ) : (
                    <Button
                      className="w-full bg-blue-600 text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)] transition hover:bg-blue-500 active:bg-blue-700"
                      size="lg"
                      onClick={handleCheckout}
                      disabled={placing || !address || !selectedRate}
                    >
                      {placing ? (<><Loader2 size={16} className="mr-2 animate-spin" />Membuat order…</>) : 'Buat Order'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* Custom Confirm Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowClearConfirm(false)}
          />
          {/* Modal */}
          <div className="relative w-full max-w-sm rounded-xl bg-white shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="p-6">
              <div className="mb-4 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">Kosongkan Keranjang?</h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Semua item akan dihapus dari keranjang belanja. Tindakan ini tidak dapat dibatalkan.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleClearCart}
                  className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700"
                >
                  Ya, Kosongkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}