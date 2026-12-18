'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Pencil, Trash2, Landmark, Wallet, QrCode, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { apiFetch } from '@/lib/api';

const KIND_LABEL: Record<string, string> = { bank: 'Transfer Bank', ewallet: 'E-Wallet', qris: 'QRIS' };

export default function PembayaranPage() {
  const { user, loading } = useAuth();
  const token = typeof window !== 'undefined' ? getToken() : null;
  const H: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const [methods, setMethods] = useState<any[]>([]);
  const [form, setForm] = useState<any | null>(null);
  const [confirmDel, setConfirmDel] = useState<any | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const say = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };
  const load = () => apiFetch<any>('/api/admin/payment-methods', { headers: H }).then((r) => setMethods(r.methods ?? [])).catch(() => {});

  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);

  if (loading || !user || user.role !== 'admin') {
    return <div className="min-h-screen bg-[#2b2b2b] text-gray-300 flex items-center justify-center">Memuat…</div>;
  }

  const openNew = () => setForm({ kind: 'bank', provider: '', account_number: '', account_holder: '', image_url: '', instructions: '', sort_order: '0', is_active: true });
  const openEdit = (m: any) => setForm({ ...m, sort_order: String(m.sort_order ?? 0) });

  const save = async () => {
    if (!form) return;
    setBusy(true);
    try {
      const payload = {
        kind: form.kind,
        provider: form.provider,
        account_number: form.account_number || null,
        account_holder: form.account_holder || null,
        image_url: form.image_url || null,
        instructions: form.instructions || null,
        sort_order: Number(form.sort_order) || 0,
        is_active: !!form.is_active,
      };
      if (form.id) await apiFetch(`/api/admin/payment-methods/${form.id}`, { method: 'PUT', headers: H, body: JSON.stringify(payload) });
      else await apiFetch('/api/admin/payment-methods', { method: 'POST', headers: H, body: JSON.stringify(payload) });
      say('Tersimpan');
      setForm(null);
      load();
    } catch (e: any) { say(e.message); }
    finally { setBusy(false); }
  };

  const toggle = async (m: any) => {
    await apiFetch(`/api/admin/payment-methods/${m.id}`, { method: 'PUT', headers: H, body: JSON.stringify({ is_active: !m.is_active }) });
    load();
  };
  const doDelete = async () => {
    if (!confirmDel) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/payment-methods/${confirmDel.id}`, { method: 'DELETE', headers: H });
      say('Dihapus');
      load();
    } catch (e: any) { say(e.message); }
    finally { setBusy(false); setConfirmDel(null); }
  };

  const input = 'w-full rounded-md border border-[#6b6b6b] bg-[#3a3a3a] px-3 py-2 text-sm text-gray-100 focus:border-blue-400 focus:outline-none';
  const lbl = 'block text-[11px] font-bold tracking-wide text-gray-400 mb-1';
  const btn = 'rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50';
  const btnGray = 'rounded-md bg-[#434343] px-3 py-2 text-sm text-gray-200 hover:bg-[#4b4b4b]';
  const card = 'rounded-lg border border-[#6b6b6b] bg-[#313131] p-4';

  return (
    <div className="min-h-screen bg-[#2b2b2b] text-gray-100">
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[#6b6b6b] bg-[#262626] px-5 py-3">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-gray-400 hover:text-white"><ArrowLeft size={18} /></Link>
          <span className="font-extrabold tracking-wide">METODE PEMBAYARAN</span>
        </div>
        <button onClick={openNew} className={btn}><Plus size={14} className="inline mr-1" /> Tambah Metode</button>
      </div>

      {msg && <div className="mx-5 mt-4 rounded-md border border-blue-400 bg-blue-500/10 px-4 py-2 text-sm text-blue-200">{msg}</div>}

      <div className="p-5">
        <div className={card}>
          {methods.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">Belum ada metode pembayaran. Customer tidak akan melihat tujuan pembayaran di order mereka — tambah sekarang.</p>
          ) : (
            <div className="space-y-2">
              {methods.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 rounded-md border border-[#6b6b6b] bg-[#3a3a3a] px-3 py-2 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0 text-gray-400">
                      {m.kind === 'bank' ? <Landmark size={15} /> : m.kind === 'ewallet' ? <Wallet size={15} /> : <QrCode size={15} />}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{m.provider} <span className="text-gray-400 font-normal">· {KIND_LABEL[m.kind] ?? m.kind}</span></p>
                      <p className="text-xs text-gray-400 truncate">
                        {m.kind === 'qris' ? (m.image_url ? 'Gambar QRIS terpasang' : 'URL gambar kosong') : `${m.account_number ?? '—'} · a.n. ${m.account_holder ?? '—'}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => toggle(m)} className={`rounded px-2 py-1 text-xs font-bold ${m.is_active ? 'bg-green-600/20 text-green-400' : 'bg-gray-600/30 text-gray-400'}`}>
                      {m.is_active ? 'AKTIF' : 'NONAKTIF'}
                    </button>
                    <button onClick={() => openEdit(m)} className="text-gray-400 hover:text-blue-400" title="Edit"><Pencil size={14} /></button>
                    <button onClick={() => setConfirmDel(m)} className="text-gray-400 hover:text-red-400" title="Hapus"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setForm(null)} />
          <div className="relative w-full max-w-lg rounded-lg border border-[#6b6b6b] bg-[#313131] p-5 max-h-[88vh] overflow-y-auto">
            <h2 className="font-bold mb-4">{form.id ? 'Edit Metode Pembayaran' : 'Tambah Metode Pembayaran'}</h2>
            <div className="space-y-3">
              <div>
                <span className={lbl}>TIPE</span>
                <select className={input} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  <option value="bank">Transfer Bank</option>
                  <option value="ewallet">E-Wallet</option>
                  <option value="qris">QRIS</option>
                </select>
              </div>
              <div>
                <span className={lbl}>NAMA PENYEDIA</span>
                <input className={input} placeholder={form.kind === 'qris' ? 'mis. QRIS Toko SparepartKu' : 'mis. BCA / DANA'} value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} />
              </div>
              {form.kind !== 'qris' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className={lbl}>NOMOR REKENING / AKUN</span>
                    <input className={input} placeholder="mis. 1234567890" value={form.account_number} onChange={(e) => setForm({ ...form, account_number: e.target.value })} />
                  </div>
                  <div>
                    <span className={lbl}>ATAS NAMA</span>
                    <input className={input} placeholder="mis. Toko SparepartKu" value={form.account_holder} onChange={(e) => setForm({ ...form, account_holder: e.target.value })} />
                  </div>
                </div>
              )}
              {form.kind === 'qris' && (
                <div>
                  <span className={lbl}>URL GAMBAR QRIS</span>
                  <input className={input} placeholder="https://…/qris-toko.png" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
                  {form.image_url && <img src={form.image_url} alt="Pratinjau QRIS" className="mt-2 w-40 rounded border border-[#6b6b6b] bg-white p-1" />}
                </div>
              )}
              <div>
                <span className={lbl}>CATATAN TAMBAHAN (OPSIONAL)</span>
                <input className={input} placeholder="mis. kirim bukti transfer ke WhatsApp toko" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className={lbl}>URUTAN TAMPIL</span>
                  <input className={input} type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-sm text-gray-300">
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                    Aktif ditampilkan ke customer
                  </label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button className={btnGray} onClick={() => setForm(null)}>Batal</button>
              <button className={btn} disabled={busy || !form.provider?.trim()} onClick={save}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {confirmDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setConfirmDel(null)} />
          <div className="relative w-full max-w-md rounded-lg border border-red-500/60 bg-[#313131] p-5">
            <div className="flex items-center gap-2 mb-3 text-red-400">
              <AlertTriangle size={18} />
              <h2 className="font-bold">Hapus Metode Pembayaran?</h2>
            </div>
            <p className="text-sm text-gray-200 mb-2">Anda akan menghapus <strong>{confirmDel.provider}</strong> ({KIND_LABEL[confirmDel.kind] ?? confirmDel.kind}).</p>
            <p className="text-sm text-gray-400 mb-4">Customer tidak akan lagi melihat tujuan pembayaran ini pada order Menunggu Bayar. Order yang sudah ada tidak terpengaruh.</p>
            <div className="flex justify-end gap-2">
              <button className={btnGray} onClick={() => setConfirmDel(null)}>Batal</button>
              <button className="rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50" disabled={busy} onClick={doDelete}>
                {busy ? 'Menghapus…' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}