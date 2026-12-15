'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Printer, ArrowLeft } from 'lucide-react';
import { getToken } from '@/lib/auth';
import { apiFetch, formatRupiah } from '@/lib/api';
import { getStoreSettings } from '@/lib/storeSettings';

const tgl = (iso: string | Date) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
    .format(typeof iso === 'string' ? new Date(iso) : iso);

/* ===================================================================
   FUNGSI TERBILANG — konversi angka ke teks Bahasa Indonesia
   Mendukung hingga Triliun (999.999.999.999.999)
   =================================================================== */
function terbilang(n: number): string {
  const num = Math.floor(Number(n) || 0);
  if (num === 0) return 'Nol';

  const satuan = [
    '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh',
    'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas',
  ];

  const tigaDigit = (x: number): string => {
    let hasil = '';
    const r = Math.floor(x / 100);
    const sisa = x % 100;
    if (r > 0) {
      hasil += satuan[r] + ' Ratus';
      if (sisa > 0) hasil += ' ';
    }
    if (sisa > 0) {
      if (sisa < 12) hasil += satuan[sisa];
      else if (sisa < 20) hasil += satuan[sisa - 10] + ' Belas';
      else {
        const p = Math.floor(sisa / 10);
        const s = sisa % 10;
        hasil += satuan[p] + ' Puluh';
        if (s > 0) hasil += ' ' + satuan[s];
      }
    }
    return hasil;
  };

  const kelipatan = ['', 'Ribu', 'Juta', 'Miliar', 'Triliun'];
  const bagian: string[] = [];
  let idx = 0;
  let x = num;
  while (x > 0 && idx < kelipatan.length) {
    const seg = x % 1000;
    if (seg > 0) {
      if (idx === 1 && seg === 1) {
        bagian.unshift('Seribu');
      } else {
        const t = tigaDigit(seg);
        bagian.unshift(t + (kelipatan[idx] ? ' ' + kelipatan[idx] : ''));
      }
    }
    x = Math.floor(x / 1000);
    idx++;
  }
  return bagian.join(' ');
}

export default function PrintInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const token = typeof window !== 'undefined' ? getToken() : null;

  const [order, setOrder] = useState<any>(null);
  const [store, setStore] = useState<any>(null);
  const [error, setError] = useState('');
  const [printed, setPrinted] = useState(false);

  useEffect(() => {
    if (!id || !token) return;
    apiFetch<any>(`/api/orders/${id}`, { token })
      .then((r) => setOrder(r.order ?? r))
      .catch((e) => setError(e.message || 'Order tidak ditemukan.'));
    getStoreSettings().then(setStore).catch(() => {});
  }, [id, token]);

  useEffect(() => {
    if (!order || printed) return;
    const t = setTimeout(() => {
      setPrinted(true);
      window.print();
    }, 800);
    return () => clearTimeout(t);
  }, [order, printed]);

  if (error) {
    return (
      <div className="min-h-screen bg-gray-200 flex items-center justify-center p-6">
        <div className="rounded-lg border border-red-200 bg-white p-6 text-red-700">{error}</div>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="min-h-screen bg-gray-200 flex items-center justify-center text-gray-500">
        Memuat invoice…
      </div>
    );
  }

  const addr = order.addresses;
  const storeAddr = store
    ? [store.address, store.city, store.province, store.postal_code].filter(Boolean).join(', ')
    : '';
  const storeName = store?.store_name || 'SparepartKu';

  return (
    <div className="min-h-screen bg-gray-200 py-8 print:bg-white print:py-0">
      <style>{`
        @page { size: A4; margin: 14mm; }
        @media print {
          body { background: #fff !important; }
          nav, footer { display: none !important; }
          .no-print { display: none !important; }
          .invoice { box-shadow: none !important; border: none !important; margin: 0 !important; max-width: none !important; padding: 0 !important; }
          .invoice, .invoice * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      <div className="no-print container mx-auto mb-4 flex max-w-[210mm] items-center justify-between px-2">
        <a href={`/orders/${id}`} className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
          <ArrowLeft size={14} /> Kembali ke order
        </a>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Printer size={15} /> Cetak
        </button>
      </div>

      <div className="invoice container mx-auto max-w-[210mm] bg-white px-10 py-10 shadow-lg text-gray-900">
        {/* ===== HEADER TOKO ===== */}
        <div className="flex items-center justify-between gap-6 border-b-2 border-gray-800 pb-5">
          <div className="flex items-center gap-5">
            {store?.logo_url ? (
              <img src={store.logo_url} alt={storeName} className="h-24 w-auto max-w-[150px] object-contain" />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-gradient-to-br from-orange-700 to-amber-700 text-4xl font-bold text-white">
                {storeName.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-gray-900">{storeName}</h1>
              {storeAddr && <p className="mt-1 max-w-[320px] text-sm leading-snug text-gray-600">{storeAddr}</p>}
              {(store?.phone || store?.email) && (
                <p className="mt-0.5 text-sm text-gray-600">
                  {store?.phone}{store?.phone && store?.email ? ' · ' : ''}{store?.email}
                </p>
              )}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">Invoice</p>
            <p className="mt-1 font-mono text-xl font-bold text-gray-900">{order.order_number}</p>
          </div>
        </div>

        <p className="mt-4 text-sm text-gray-500">Tanggal order: {tgl(order.created_at)}</p>

        {/* ===== ALAMAT & KURIR ===== */}
        <div className="mt-6 grid grid-cols-2 gap-8">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">Dikirim Kepada</p>
            {addr ? (
              <>
                <p className="text-sm font-semibold">{addr.recipient_name}</p>
                {addr.phone && <p className="text-sm text-gray-600">{addr.phone}</p>}
                <p className="text-sm text-gray-600">
                  {addr.address}{addr.city ? ', ' + addr.city : ''}{addr.province ? ', ' + addr.province : ''} {addr.postal_code ?? ''}
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-400">—</p>
            )}
          </div>
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">Kurir & Resi</p>
            <p className="text-sm">{order.couriers?.name ?? '—'}</p>
            {order.tracking_number && <p className="font-mono text-sm font-semibold">{order.tracking_number}</p>}
          </div>
        </div>

        {/* ===== TABEL ITEM ===== */}
        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b-2 border-gray-800 text-left">
              <th className="py-2 font-bold">Item</th>
              <th className="py-2 text-right font-bold">Qty</th>
              <th className="py-2 text-right font-bold">Harga</th>
              <th className="py-2 text-right font-bold">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {(order.order_items ?? []).map((i: any) => (
              <tr key={i.id} className="border-b border-gray-200">
                <td className="py-2">
                  <p className="font-medium">{i.product_name}</p>
                  <p className="text-xs text-gray-500">{i.sku}</p>
                </td>
                <td className="py-2 text-right">{i.quantity}</td>
                <td className="py-2 text-right">{formatRupiah(i.unit_price)}</td>
                <td className="py-2 text-right font-medium">{formatRupiah(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* ===== RINGKASAN + TERBILANG ===== */}
        <div className="mt-4 flex justify-end">
          <div className="w-80 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>{formatRupiah(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Ongkir</span><span>{formatRupiah(order.shipping_cost)}</span></div>
            <div className="flex justify-between border-t-2 border-gray-800 pt-1 text-base font-bold">
              <span>Total</span><span>{formatRupiah(order.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* ===== TERBILANG ===== */}
        <div className="mt-4 rounded border-2 border-gray-800 bg-gray-50 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Terbilang</p>
          <p className="mt-0.5 text-sm italic font-semibold text-gray-900">
            {terbilang(order.total_amount)} Rupiah
          </p>
        </div>

        {/* ===== FOOTER ===== */}
        <div className="mt-10 flex items-center justify-between border-t border-gray-300 pt-4 text-xs text-gray-500">
          <p>Terima kasih atas kepercayaan Anda.</p>
          <p className="font-mono">{order.order_number}</p>
        </div>
      </div>
    </div>
  );
}