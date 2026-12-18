'use client';

import { useEffect, useMemo, useState } from 'react';
import { Landmark, Wallet, QrCode, Copy, Check, Loader2, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiFetch, formatRupiah } from '@/lib/api';
import { getToken } from '@/lib/auth';

const tgl = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export default function PaymentPanel({ orderId }: { orderId: string }) {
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
  const [qrisOpen, setQrisOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId || !token) return;
    apiFetch<any>(`/api/orders/${orderId}`, { headers: H }).then((r) => setOrder(r.order ?? r)).catch(() => setOrder(null));
    apiFetch<any>('/api/payment/methods').then((r) => setMethods(r.methods ?? [])).catch(() => setMethods([]));
    apiFetch<any>(`/api/orders/${orderId}/payment-confirmation`, { headers: H })
      .then((r) => setConfirmation(r.confirmation))
      .catch(() => setConfirmation(null));
  }, [orderId, token]);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? '' : c)), 1500);
    } catch {}
  };

  const confirmPayment = async () => {
    setConfirming(true);
    setError('');
    try {
      const r = await apiFetch<any>(`/api/orders/${orderId}/confirm-payment`, {
        method: 'POST', headers: H, body: JSON.stringify({}),
      });
      setConfirmation(r.confirmation);
    } catch (e: any) {
      setError(e.message || 'Gagal mengirim konfirmasi.');
    } finally {
      setConfirming(false);
    }
  };

  if (!order || order.status !== 'pending') return null;

  const banks = methods.filter((m) => m.kind === 'bank');
  const wallets = methods.filter((m) => m.kind === 'ewallet');
  const qris = methods.filter((m) => m.kind === 'qris');
  const destinations = [...banks, ...wallets];

  return (
    <>
      <div className="sticky top-0 z-40 border-b border-blue-200 bg-blue-50/95 backdrop-blur supports-[backdrop-filter]:bg-blue-50/85">
        <div className="container mx-auto flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Total bayar</p>
              <p className="text-xl font-extrabold leading-tight text-blue-800">{formatRupiah(order.total_amount)}</p>
            </div>
            <button
              onClick={() => copy(String(order.total_amount), 'total')}
              className="rounded-md border border-blue-200 bg-white p-1.5 text-blue-600 hover:bg-blue-100"
              title="Salin nominal"
            >
              {copied === 'total' ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {destinations.length === 0 && (
              <span className="text-xs text-amber-700">Belum ada metode pembayaran diatur admin.</span>
            )}
            {destinations.map((m) => (
              <span key={m.id} className="flex items-center gap-2 rounded-md border border-blue-200 bg-white px-2 py-1">
                {m.kind === 'bank' ? <Landmark size={12} className="text-blue-600" /> : <Wallet size={12} className="text-blue-600" />}
                <span className="text-xs font-semibold text-gray-800">{m.provider}</span>
                <span className="font-mono text-xs font-bold text-gray-900">{m.account_number}</span>
                <button onClick={() => copy(m.account_number ?? '', m.id)} className="text-gray-400 hover:text-blue-600" title="Salin nomor">
                  {copied === m.id ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                </button>
              </span>
            ))}
            {qris.length > 0 && (
              <button
                onClick={() => setQrisOpen(true)}
                className="flex items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <QrCode size={12} /> QRIS
              </button>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2">
            {error && <span className="text-xs text-red-600">{error}</span>}
            {confirmation ? (
              <span className="flex items-center gap-1.5 rounded-md border border-green-300 bg-green-100 px-2.5 py-1.5 text-xs font-semibold text-green-800">
                <ShieldCheck size={13} /> Menunggu verifikasi admin
              </span>
            ) : (
              <Button size="sm" onClick={confirmPayment} disabled={confirming || methods.length === 0}>
                {confirming ? (<><Loader2 size={13} className="mr-1.5 animate-spin" />Mengirim…</>) : 'Saya Sudah Bayar'}
              </Button>
            )}
          </div>
        </div>
        <p className="container mx-auto px-4 pb-1.5 text-[11px] text-blue-700">
          Cantumkan nomor order <strong>{order.order_number}</strong> pada berita transfer.
          {confirmation && <> Dikonfirmasi {tgl(confirmation.confirmed_at)}.</>}
        </p>
      </div>

      {qrisOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setQrisOpen(false)} />
          <div className="relative w-full max-w-sm rounded-xl border border-gray-200 bg-white p-5 text-center shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-gray-900">Scan QRIS</h2>
              <button onClick={() => setQrisOpen(false)} className="text-gray-400 hover:text-gray-700" aria-label="Tutup">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              {qris.map((m) => (
                <div key={m.id}>
                  <p className="mb-2 text-sm font-semibold text-gray-900">{m.provider}</p>
                  {m.image_url ? (
                    <img src={m.image_url} alt={`QRIS ${m.provider}`} className="mx-auto w-56 rounded border border-gray-200" />
                  ) : (
                    <p className="text-xs text-amber-700">Gambar QRIS belum dipasang admin.</p>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-gray-500">Scan dengan aplikasi e-wallet / mobile banking Anda.</p>
          </div>
        </div>
      )}
    </>
  );
}