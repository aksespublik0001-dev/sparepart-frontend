'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Undo2, MapPin, Phone, Mail, Clock, Banknote, CreditCard,
  Loader2, CheckCircle2, AlertTriangle, Copy, Check, Camera, X, ImagePlus,
  Package, Info, XCircle,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { apiFetch, formatRupiah, API_BASE } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { getStoreSettings } from '@/lib/storeSettings';

type Photo = { local: string; remote: string | null; uploading: boolean };

const RSTATUS: Record<string, [string, string]> = {
  requested: ['DIAJUKAN', 'bg-amber-100 text-amber-800'],
  approved: ['DISETUJUI', 'bg-blue-100 text-blue-800'],
  refunded: ['DANA DIKIRIM', 'bg-green-100 text-green-800'],
  rejected: ['DITOLAK', 'bg-red-100 text-red-800'],
};
const tgl = (iso: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export default function ReturnRequestPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const token = typeof window !== 'undefined' ? getToken() : null;
  const fileRef = useRef<HTMLInputElement>(null);

  const [order, setOrder] = useState<any>(null);
  const [store, setStore] = useState<any>(null);
  const [refund, setRefund] = useState<any>(null);
  const [existing, setExisting] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  const [reason, setReason] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!id || !token) return;
    Promise.all([
      apiFetch<any>(`/api/orders/${id}`, { token }).then((r) => r.order ?? r),
      getStoreSettings(),
      apiFetch<any>(`/api/returns/my-refund`, { token }).then((r) => r.refund).catch(() => null),
      apiFetch<any>(`/api/returns/check/${id}`, { token }).then((r) => r.return).catch(() => null),
    ])
      .then(([o, s, rf, ex]) => {
        setOrder(o);
        setStore(s);
        setRefund(rf);
        setExisting(ex);
      })
      .catch((e) => setError(e.message || 'Gagal memuat data order.'))
      .finally(() => setLoading(false));
  }, [id, token]);

  const canReturn = order?.status === 'delivered';
  const hasBank = !!refund?.bank_account;
  const storeAddr = store
    ? [store.address, store.city, store.province, store.postal_code].filter(Boolean).join(', ')
    : '';

  const orderItems: any[] = order?.order_items ?? [];

  const toggleItem = (itemId: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedItems.size === orderItems.length) setSelectedItems(new Set());
    else setSelectedItems(new Set(orderItems.map((i: any) => i.id)));
  };

  const selectedItemsList = orderItems.filter((i: any) => selectedItems.has(i.id));
  const estimatedRefund = selectedItemsList.reduce((sum: number, i: any) => sum + Number(i.subtotal ?? 0), 0);

  const anyUploading = photos.some((p) => p.uploading);
  const allUploaded = photos.length > 0 && photos.every((p) => !!p.remote);

  const copyAddr = async () => {
    try {
      await navigator.clipboard.writeText(`${store?.store_name || 'Toko'}\n${storeAddr}\n${store?.phone || ''}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  const onPickFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError('');

    const newSlots: Photo[] = files.map((f) => ({ local: URL.createObjectURL(f), remote: null, uploading: true }));
    setPhotos((prev) => [...prev, ...newSlots]);

    await Promise.all(
      files.map(async (file, idx) => {
        const fd = new FormData();
        fd.append('image', file);
        try {
          const r = await fetch(`${API_BASE}/api/returns/evidence`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: fd,
          });
          const data = await r.json();
          if (!r.ok) throw new Error(data.error || 'Gagal mengunggah foto');
          setPhotos((prev) =>
            prev.map((p) => (p.local === newSlots[idx].local ? { ...p, remote: data.evidence_url, uploading: false } : p)),
          );
        } catch (err: any) {
          setPhotos((prev) =>
            prev.map((p) => (p.local === newSlots[idx].local ? { ...p, uploading: false } : p)),
          );
          setError(err.message || 'Salah satu foto gagal diunggah. Coba lagi.');
        }
      }),
    );

    if (fileRef.current) fileRef.current.value = '';
  };

  const removePhoto = (local: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.local === local);
      if (target) URL.revokeObjectURL(target.local);
      return prev.filter((p) => p.local !== local);
    });
  };

  const submit = async () => {
    setError('');
    if (selectedItems.size === 0) return setError('Pilih minimal 1 item yang akan diretur.');
    if (!reason.trim()) return setError('Alasan retur wajib diisi.');
    if (anyUploading) return setError('Tunggu semua foto selesai diunggah.');
    if (!allUploaded) return setError('Foto bukti barang rusak wajib diunggah.');

    setSubmitting(true);
    try {
      const evidence_urls = photos.map((p) => p.remote).filter(Boolean) as string[];
      const return_items = selectedItemsList.map((i: any) => ({
        id: i.id,
        product_name: i.product_name,
        sku: i.sku,
        quantity: Number(i.quantity),
        unit_price: Number(i.unit_price),
        subtotal: Number(i.subtotal),
      }));

      await apiFetch('/api/returns', {
        method: 'POST',
        token,
        body: JSON.stringify({ order_id: id, reason: reason.trim(), evidence_urls, return_items }),
      });
      setSuccess(true);
    } catch (e: any) {
      setError(e.message || 'Gagal mengajukan retur. Coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto px-4 py-24 text-center text-gray-500">Memuat…</div>
      </div>
    );
  }

  // ===== LAYAR: RETUR SUDAH ADA (kunci form, cegah double retur) =====
  if (existing) {
    const st = RSTATUS[existing.status] ?? [existing.status, 'bg-gray-100 text-gray-700'];
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto max-w-lg px-4 py-12">
          <Link href={`/orders/${id}`} className="mb-5 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
            <ArrowLeft size={14} /> Kembali ke detail order
          </Link>
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              {existing.status === 'rejected' ? <XCircle size={32} /> : <Info size={32} />}
            </div>
            <h1 className="mt-5 text-2xl font-bold text-gray-900">Retur Sudah Diajukan</h1>
            <p className="mt-2 text-sm text-gray-600">
              Order <strong>{order?.order_number}</strong> sudah memiliki pengajuan retur. Kamu tidak dapat mengajukan retur lagi untuk order ini.
            </p>

            <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4 text-left text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Status</span>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${st[1]}`}>{st[0]}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-gray-500">Diajukan</span>
                <span className="font-medium text-gray-900">{tgl(existing.created_at)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-gray-500">Nominal refund</span>
                <span className="font-bold text-blue-700">{formatRupiah(existing.refund_amount)}</span>
              </div>
              <div className="mt-2 border-t border-gray-200 pt-2">
                <p className="text-gray-500">Alasan</p>
                <p className="mt-0.5 font-medium text-gray-900">{existing.reason}</p>
              </div>
              {existing.notes && (
                <div className="mt-2 border-t border-gray-200 pt-2">
                  <p className="text-gray-500">Catatan admin</p>
                  <p className="mt-0.5 text-gray-800">{existing.notes}</p>
                </div>
              )}
            </div>

            {existing.status === 'rejected' && (
              <p className="mt-4 text-xs text-red-600">
                Pengajuan ditolak. Silakan hubungi admin untuk penjelasan lebih lanjut.
              </p>
            )}

            <div className="mt-6 flex justify-center gap-3">
              <Button variant="outline" onClick={() => router.push(`/orders/${id}`)}>
                Kembali ke Order
              </Button>
              <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={() => router.push('/orders')}>
                Daftar Order
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== LAYAR: SUKES =====
  if (success) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto max-w-lg px-4 py-16">
          <div className="rounded-2xl border border-green-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
              <CheckCircle2 size={32} />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-gray-900">Retur Diajukan</h1>
            <p className="mt-2 text-sm text-gray-600">
              Permintaan retur untuk order <strong>{order?.order_number}</strong> sudah terkirim.
              Admin akan meninjau dan menghubungimu.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Button variant="outline" onClick={() => router.push(`/orders/${id}`)}>
                Kembali ke Order
              </Button>
              <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={() => router.push('/orders')}>
                Daftar Order
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto max-w-3xl px-4 py-8">
        <Link href={`/orders/${id}`} className="mb-5 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={14} /> Kembali ke detail order
        </Link>

        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
          <Undo2 size={22} className="text-violet-600" /> Ajukan Retur & Refund
        </h1>
        <p className="mt-1 text-sm text-gray-500">Order {order?.order_number}</p>

        {/* Alamat toko */}
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-amber-800">
              <MapPin size={15} /> Kirim Barang Retur Ke
            </h2>
            {storeAddr && (
              <button onClick={copyAddr} className="text-amber-600 hover:text-amber-800" title="Salin alamat">
                {copied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
              </button>
            )}
          </div>
          <div className="mt-3 flex items-center gap-3">
            {store?.logo_url ? (
              <img src={store.logo_url} alt={store?.store_name} className="h-12 w-12 rounded-lg object-contain" />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-orange-700 to-amber-700 text-lg font-bold text-white">
                {(store?.store_name || 'S').charAt(0)}
              </div>
            )}
            <div>
              <p className="font-bold text-gray-900">{store?.store_name || 'SparepartKu'}</p>
              {storeAddr && <p className="text-sm text-gray-700">{storeAddr}</p>}
            </div>
          </div>
          <div className="mt-3 grid gap-1 text-sm text-gray-700 sm:grid-cols-2">
            {store?.phone && <p className="flex items-center gap-1.5"><Phone size={13} className="text-amber-600" /> {store.phone}</p>}
            {store?.email && <p className="flex items-center gap-1.5"><Mail size={13} className="text-amber-600" /> {store.email}</p>}
            {store?.operating_hours && <p className="flex items-center gap-1.5"><Clock size={13} className="text-amber-600" /> {store.operating_hours}</p>}
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" /> {error}
          </div>
        )}

        {!canReturn ? (
          <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 text-center text-gray-500">
            <p className="text-sm">
              Retur hanya dapat diajukan untuk order dengan status <strong>SELESAI</strong>.
              Status order ini: <strong>{order?.status?.toUpperCase()}</strong>.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-5 rounded-2xl border border-gray-200 bg-white p-6">
            {/* PILIH ITEM */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                  <Package size={15} className="text-violet-600" /> Pilih Item yang Diretur <span className="text-orange-600">*</span>
                </h3>
                <button type="button" onClick={selectAll} className="text-xs font-medium text-blue-600 hover:text-blue-800">
                  {selectedItems.size === orderItems.length ? 'Batal Pilih Semua' : 'Pilih Semua'}
                </button>
              </div>
              <p className="mb-3 text-xs text-gray-500">Centang item yang ingin kamu retur. Bisa lebih dari 1 item.</p>

              <div className="space-y-2">
                {orderItems.map((item: any) => {
                  const isSelected = selectedItems.has(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                        isSelected ? 'border-violet-400 bg-violet-50' : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <input type="checkbox" checked={isSelected} onChange={() => toggleItem(item.id)} className="mt-1 h-4 w-4 accent-violet-600" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900">{item.product_name}</p>
                        <p className="text-xs text-gray-500">{item.sku} · {item.quantity} × {formatRupiah(item.unit_price)}</p>
                      </div>
                      <p className="font-bold text-gray-900">{formatRupiah(item.subtotal)}</p>
                    </label>
                  );
                })}
              </div>

              {selectedItems.size > 0 && (
                <div className="mt-3 flex items-center justify-between rounded-lg bg-blue-50 px-4 py-2 text-sm">
                  <span className="text-gray-700"><strong>{selectedItems.size}</strong> item dipilih</span>
                  <span className="font-bold text-blue-700">Estimasi refund: {formatRupiah(estimatedRefund)}</span>
                </div>
              )}
            </div>

            {/* Foto bukti multi */}
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <Camera size={15} className="text-violet-600" /> Foto Bukti Barang Rusak <span className="text-orange-600">*</span>
              </h3>
              <p className="mb-3 mt-1 text-xs text-gray-500">Wajib. Unggah satu atau beberapa foto (mis. semua barang berjajar + close-up kerusakan).</p>

              <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onPickFiles} />

              <div className="flex flex-wrap gap-3">
                {photos.map((p) => (
                  <div key={p.local} className="relative">
                    <img src={p.local} alt="bukti" className="h-28 w-28 rounded-lg border border-gray-200 object-cover" />
                    {p.uploading ? (
                      <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50 text-white">
                        <Loader2 size={20} className="animate-spin" />
                      </div>
                    ) : (
                      <button
                        onClick={() => removePhoto(p.local)}
                        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600"
                        aria-label="Hapus foto"
                      >
                        <X size={14} />
                      </button>
                    )}
                    {p.remote && !p.uploading && (
                      <span className="absolute bottom-1 left-1 rounded bg-green-600 px-1.5 py-0.5 text-[10px] font-bold text-white">✓</span>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-28 w-28 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 text-gray-400 transition hover:border-violet-400 hover:text-violet-500"
                >
                  <ImagePlus size={26} />
                  <span className="text-xs font-medium">Tambah foto</span>
                </button>
              </div>
            </div>

            {/* Alasan */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                Alasan Retur <span className="text-orange-600">*</span>
              </span>
              <textarea
                className="min-h-[100px] w-full rounded-lg border border-[#D8CFC2] bg-white p-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: barang tidak sesuai deskripsi / rusak saat diterima / part tidak cocok dengan kendaraan"
              />
            </label>

            {/* Rekening read-only */}
            <div className="border-t border-gray-100 pt-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <Banknote size={15} className="text-blue-600" /> Dana Refund Dikirim Ke
              </h3>
              {hasBank ? (
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <CreditCard size={18} className="text-blue-600" />
                  <div className="text-sm">
                    <p className="font-semibold text-gray-900">{refund.bank_name || 'Bank'} · {refund.bank_account}</p>
                    <p className="text-xs text-gray-600">a.n. {refund.account_holder || '—'}</p>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  <div>
                    <p>Kamu belum mengisi rekening refund di profil.</p>
                    <Link href="/profile" className="mt-1 inline-block font-semibold text-blue-600 hover:underline">Lengkapi di Profil →</Link>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-gray-100 pt-5">
              <div>
                <p className="text-xs text-gray-500">Estimasi refund</p>
                <p className="text-lg font-bold text-blue-700">{formatRupiah(estimatedRefund)}</p>
              </div>
              <Button
                className="bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                onClick={submit}
                disabled={submitting || anyUploading || !hasBank || selectedItems.size === 0 || !allUploaded}
              >
                {submitting ? (<><Loader2 size={15} className="mr-2 animate-spin" />Mengirim…</>) : (<><Undo2 size={15} className="mr-2" />Kirim Pengajuan</>)}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}