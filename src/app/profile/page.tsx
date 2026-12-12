'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Mail, Phone, CalendarDays, ShieldCheck, MapPin, Plus, Pencil, Trash2,
  Star, KeyRound, ShoppingBag, Landmark, Save, Check,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { apiFetch, getMe, getAddresses, createAddress, getMyOrders, getProfile, updateProfile, formatRupiah, type Address, type Order, type User } from '@/lib/api';

const SM: Record<string, [string, string, string]> = {
  pending: ['MENUNGGU BAYAR', 'bg-amber-100', 'text-amber-800'],
  paid: ['DIBAYAR', 'bg-blue-100', 'text-blue-800'],
  shipped: ['DIKIRIM', 'bg-violet-100', 'text-violet-800'],
  delivered: ['SELESAI', 'bg-green-100', 'text-green-800'],
  cancelled: ['DIBATALKAN', 'bg-red-100', 'text-red-800'],
};
const tgl = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '—' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(d);
};
const addrLine = (a: Address) => [a.address, a.city, a.province, a.postal_code].filter(Boolean).join(', ');
const emptyAddr = { recipient_name: '', phone: '', address: '', city: '', province: '', postal_code: '', label: '', is_default: false };

function ProfileShell() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="container mx-auto px-4 py-24 text-center text-gray-500">Memuat profil…</div>
    </div>
  );
}

function ProfileInner() {
  const { user, loading, login: authLogin } = useAuth();
  const router = useRouter();
  const search = useSearchParams();
  const token = typeof window !== 'undefined' ? getToken() : null;

  const [me, setMe] = useState<User | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [pf, setPf] = useState({ full_name: '', email: '' });
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [bankOpen, setBankOpen] = useState(false);
  const [bank, setBank] = useState({ bank_name: '', bank_account: '', account_holder: '' });
  const [addrForm, setAddrForm] = useState<any | null>(null);
  const [addrEditId, setAddrEditId] = useState<string | null>(null);
  const [delAddr, setDelAddr] = useState<Address | null>(null);

  const say = (kind: 'ok' | 'err', msg: string) => {
    setToast({ kind, msg });
    setTimeout(() => setToast((t) => (t && t.msg === msg ? null : t)), 4000);
  };

  const load = () => {
    if (!token) return;
    setDataLoading(true);
    const H = { Authorization: `Bearer ${token}` };
    Promise.all([
      getProfile(token).catch(() => getMe(token).then((r) => ({ user: { ...r.user, bank_name: null, bank_account: null, account_holder: null } }))),
      getAddresses(token).catch(() => ({ addresses: [] })),
      getMyOrders(token, 1, 50).catch(() => ({ orders: [] })),
    ])
      .then(([m, a, o]) => {
        setMe(m.user);
        setAddresses(a.addresses);
        setOrders(o.orders);
        setPf({ full_name: m.user.full_name, email: m.user.email ?? '' });
        setBank({ bank_name: m.user.bank_name ?? '', bank_account: m.user.bank_account ?? '', account_holder: m.user.account_holder ?? '' });
      })
      .catch((e) => say('err', e.message))
      .finally(() => setDataLoading(false));
  };

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace('/login'); return; }
    if (user.role === 'admin') { router.replace('/admin'); return; }
    load();
  }, [user, loading, token, router]);

  useEffect(() => {
    if (search.get('tab') === 'bank') setBankOpen(true);
  }, [search]);

  const stats = useMemo(() => {
    const valid = orders.filter((o) => o.status !== 'cancelled');
    return {
      count: orders.length,
      spent: valid.reduce((s, o) => s + Number(o.total_amount), 0),
      active: orders.filter((o) => o.status === 'pending' || o.status === 'paid' || o.status === 'shipped').length,
    };
  }, [orders]);

  const hasBank = !!(me?.bank_name && me?.bank_account && me?.account_holder);

  const saveProfile = async () => {
    if (!token || !pf.full_name.trim()) { say('err', 'Nama lengkap wajib diisi'); return; }
    setBusy(true);
    try {
      const res = await updateProfile(token, { full_name: pf.full_name.trim(), email: pf.email.trim() });
      setMe(res.user);
      authLogin(token, { id: res.user.id, full_name: res.user.full_name, phone: res.user.phone, role: res.user.role });
      setEditOpen(false);
      say('ok', 'Profil diperbarui');
    } catch (e: any) { say('err', e.message); }
    finally { setBusy(false); }
  };

  const saveBank = async () => {
    if (!token) return;
    if (!bank.bank_name.trim() || !bank.bank_account.trim() || !bank.account_holder.trim()) {
      say('err', 'Nama bank, nomor rekening, dan nama pemilik harus diisi lengkap');
      return;
    }
    setBusy(true);
    try {
      const res = await updateProfile(token, {
        bank_name: bank.bank_name.trim(),
        bank_account: bank.bank_account.trim().replace(/[^0-9]/g, ''),
        account_holder: bank.account_holder.trim(),
      });
      setMe(res.user);
      setBank({ bank_name: res.user.bank_name ?? '', bank_account: res.user.bank_account ?? '', account_holder: res.user.account_holder ?? '' });
      setBankOpen(false);
      say('ok', 'Rekening refund tersimpan');
    } catch (e: any) { say('err', e.message); }
    finally { setBusy(false); }
  };

  const savePassword = async () => {
    if (!token) return;
    if (pw.next.length < 6) { say('err', 'Password baru minimal 6 karakter'); return; }
    if (pw.next !== pw.confirm) { say('err', 'Konfirmasi password tidak cocok'); return; }
    setBusy(true);
    try {
      await apiFetch('/api/profile/password', { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ current_password: pw.current, new_password: pw.next }) });
      setPw({ current: '', next: '', confirm: '' });
      setPwOpen(false);
      say('ok', 'Password berhasil diganti');
    } catch (e: any) { say('err', e.message); }
    finally { setBusy(false); }
  };

  const saveAddress = async () => {
    if (!token || !addrForm) return;
    if (!addrForm.recipient_name.trim() || !addrForm.address.trim() || !addrForm.city.trim()) { say('err', 'Nama penerima, alamat, dan kota wajib diisi'); return; }
    setBusy(true);
    try {
      if (addrEditId) {
        await apiFetch(`/api/addresses/${addrEditId}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(addrForm) });
      } else {
        await createAddress(token, addrForm);
      }
      const a = await getAddresses(token);
      setAddresses(a.addresses);
      setAddrForm(null); setAddrEditId(null);
      say('ok', addrEditId ? 'Alamat diperbarui' : 'Alamat ditambahkan');
    } catch (e: any) { say('err', e.message); }
    finally { setBusy(false); }
  };

  const makeDefault = async (a: Address) => {
    if (!token) return;
    setAddresses((s) => s.map((x) => ({ ...x, is_default: x.id === a.id })));
    try {
      await apiFetch(`/api/addresses/${a.id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ is_default: true }) });
      say('ok', 'Alamat utama diubah');
    } catch (e: any) { say('err', e.message); load(); }
  };

  const removeAddress = async () => {
    if (!token || !delAddr) return;
    setBusy(true);
    try {
      await apiFetch(`/api/addresses/${delAddr.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      setAddresses((s) => s.filter((x) => x.id !== delAddr.id));
      say('ok', 'Alamat dihapus');
    } catch (e: any) { say('err', e.message); }
    finally { setBusy(false); setDelAddr(null); }
  };

  if (loading || !user || user.role === 'admin') {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto px-4 py-24 text-center text-gray-500">Memuat profil…</div>
      </div>
    );
  }

  const initials = (me?.full_name ?? user.full_name).split(' ').map((p) => p.charAt(0)).slice(0, 2).join('').toUpperCase();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="container mx-auto px-4 py-6">
        <div className="mb-3"><BackButton fallback="/" /></div>
        <h1 className="text-2xl font-bold text-gray-900 mb-0.5">Profil Saya</h1>
        <p className="text-sm text-gray-500 mb-4">Kelola identitas, rekening refund, dan alamat pengiriman Anda.</p>

        {toast && (
          <div className={`mb-4 px-4 py-2.5 rounded-lg text-sm border ${toast.kind === 'ok' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
            {toast.msg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* KOLOM KIRI: Profil + Rekening */}
          <div className="lg:col-span-5 space-y-4">
            <section className="bg-white border border-gray-200 rounded-xl p-5">
              {dataLoading || !me ? (
                <div className="space-y-3">
                  <div className="h-16 w-16 rounded-full bg-gray-100 animate-pulse" />
                  <div className="h-5 w-40 bg-gray-100 rounded animate-pulse" />
                  <div className="h-4 w-52 bg-gray-100 rounded animate-pulse" />
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center text-xl font-extrabold shrink-0">{initials}</div>
                    <div className="min-w-0">
                      <p className="font-bold text-gray-900 text-lg truncate">{me.full_name}</p>
                      <span className="inline-block text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 uppercase">{me.role}</span>
                    </div>
                  </div>
                  <div className="space-y-2.5 text-sm">
                    <p className="flex items-center gap-2 text-gray-700"><Phone size={15} className="text-gray-400 shrink-0" /> <span className="font-mono">{me.phone}</span></p>
                    <p className="flex items-center gap-2 text-gray-700"><Mail size={15} className="text-gray-400 shrink-0" /> <span className="truncate">{me.email || '—'}</span></p>
                    <p className="flex items-center gap-2 text-gray-700"><CalendarDays size={15} className="text-gray-400 shrink-0" /> Bergabung {me.created_at ? tgl(me.created_at) : '—'}</p>
                    <p className="flex items-center gap-2 text-gray-700">
                      <ShieldCheck size={15} className={`shrink-0 ${me.phone_verified_at ? 'text-green-600' : 'text-amber-500'}`} />
                      {me.phone_verified_at ? 'Nomor HP terverifikasi' : 'Nomor HP belum diverifikasi'}
                    </p>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button variant="outline" size="sm" className="border-gray-300 bg-white text-gray-700 hover:bg-gray-100" onClick={() => { setPf({ full_name: me.full_name, email: me.email ?? '' }); setEditOpen((s) => !s); }}>
                      <Pencil size={14} /> Edit profil
                    </Button>
                    <Button variant="outline" size="sm" className="border-gray-300 bg-white text-gray-700 hover:bg-gray-100" onClick={() => setPwOpen((s) => !s)}>
                      <KeyRound size={14} /> Ganti password
                    </Button>
                  </div>

                  {editOpen && (
                    <div className="mt-4 border-t border-gray-200 pt-4 space-y-3">
                      <div className="space-y-1"><Label>Nama lengkap</Label><Input value={pf.full_name} onChange={(e) => setPf({ ...pf, full_name: e.target.value })} /></div>
                      <div className="space-y-1"><Label>Email</Label><Input type="email" value={pf.email} onChange={(e) => setPf({ ...pf, email: e.target.value })} placeholder="nama@email.com" /></div>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" className="text-gray-700" onClick={() => setEditOpen(false)}>Batal</Button>
                        <Button className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600" onClick={saveProfile} disabled={busy}><Save size={14} /> {busy ? 'Menyimpan…' : 'Simpan'}</Button>
                      </div>
                    </div>
                  )}

                  {pwOpen && (
                    <div className="mt-4 border-t border-gray-200 pt-4 space-y-3">
                      <div className="space-y-1"><Label>Password lama</Label><Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></div>
                      <div className="space-y-1"><Label>Password baru</Label><Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></div>
                      <div className="space-y-1"><Label>Ulangi password baru</Label><Input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></div>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" className="text-gray-700" onClick={() => setPwOpen(false)}>Batal</Button>
                        <Button className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600" onClick={savePassword} disabled={busy}><Save size={14} /> {busy ? 'Menyimpan…' : 'Ganti password'}</Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className="bg-white border border-gray-200 rounded-xl p-5">
              <h2 className="font-bold text-gray-900 mb-1 flex items-center gap-2"><Landmark size={16} className="text-violet-600" /> Rekening Refund</h2>
              <p className="text-xs text-gray-500 mb-3">Wajib diisi untuk pengembalian dana retur. Diisi sekali, dipakai otomatis di setiap pengajuan retur.</p>

              {!dataLoading && !hasBank && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2 text-xs mb-3">
                  ⚠️ Rekening belum diisi — retur tidak dapat diajukan sampai rekening lengkap.
                </div>
              )}

              {hasBank && !bankOpen && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-3">
                  <p className="text-sm font-semibold text-gray-900">{me!.bank_name}</p>
                  <p className="text-lg font-mono font-bold text-violet-700 mt-0.5">{me!.bank_account}</p>
                  <p className="text-xs text-gray-500 mt-1">a.n. {me!.account_holder}</p>
                </div>
              )}

              {!bankOpen ? (
                <Button variant={hasBank ? 'outline' : 'default'} size="sm"
                  className={hasBank ? 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100' : 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600'}
                  onClick={() => { setBank({ bank_name: me?.bank_name ?? '', bank_account: me?.bank_account ?? '', account_holder: me?.account_holder ?? '' }); setBankOpen(true); }}>
                  {hasBank ? <><Pencil size={14} /> Ubah rekening</> : <><Plus size={14} /> Isi rekening</>}
                </Button>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1"><Label>Nama bank</Label><Input value={bank.bank_name} onChange={(e) => setBank({ ...bank, bank_name: e.target.value })} placeholder="BCA / Mandiri / BRI" /></div>
                  <div className="space-y-1"><Label>Nomor rekening</Label><Input inputMode="numeric" className="font-mono" value={bank.bank_account} onChange={(e) => setBank({ ...bank, bank_account: e.target.value.replace(/[^0-9]/g, '') })} placeholder="1234567890" /></div>
                  <div className="space-y-1"><Label>Nama pemilik rekening</Label><Input value={bank.account_holder} onChange={(e) => setBank({ ...bank, account_holder: e.target.value })} placeholder="Siti Aminah" /></div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" className="text-gray-700" onClick={() => setBankOpen(false)}>Batal</Button>
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600" onClick={saveBank} disabled={busy}><Save size={14} /> {busy ? 'Menyimpan…' : 'Simpan rekening'}</Button>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* KOLOM KANAN: Ringkasan + Alamat */}
          <div className="lg:col-span-7 space-y-4">
            {/* Ringkasan Belanja — horizontal compact */}
            <section className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="font-bold text-gray-900 flex items-center gap-2"><ShoppingBag size={16} className="text-blue-600" /> Ringkasan Belanja</h2>
                <Link href="/orders">
                  <Button variant="outline" size="sm" className="border-gray-300 bg-white text-gray-700 hover:bg-gray-100">Lihat semua order →</Button>
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
                  <p className="text-2xl font-extrabold text-gray-900">{stats.count}</p>
                  <p className="text-[11px] text-gray-500 mt-1">Total order</p>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
                  <p className="text-2xl font-extrabold text-amber-600">{stats.active}</p>
                  <p className="text-[11px] text-gray-500 mt-1">Berjalan</p>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
                  <p className="text-sm font-extrabold text-blue-700 mt-1.5">{formatRupiah(stats.spent)}</p>
                  <p className="text-[11px] text-gray-500 mt-1">Total belanja</p>
                </div>
              </div>
            </section>

            <section className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="font-bold text-gray-900 flex items-center gap-2"><MapPin size={16} className="text-blue-600" /> Alamat Pengiriman</h2>
                {!addrForm && (
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600" onClick={() => { setAddrEditId(null); setAddrForm({ ...emptyAddr }); }}>
                    <Plus size={14} /> Tambah alamat
                  </Button>
                )}
              </div>

              {dataLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{[0, 1].map((i) => <div key={i} className="h-32 bg-gray-100 rounded-lg animate-pulse" />)}</div>
              ) : addresses.length === 0 && !addrForm ? (
                <div className="text-center py-10 border border-dashed border-gray-300 rounded-lg">
                  <MapPin size={32} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-sm text-gray-500 mb-4">Belum ada alamat tersimpan.</p>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600" onClick={() => { setAddrEditId(null); setAddrForm({ ...emptyAddr }); }}><Plus size={14} /> Tambah alamat pertama</Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((a) => (
                    <div key={a.id} className={`border rounded-lg p-4 transition ${a.is_default ? 'border-blue-400 ring-2 ring-blue-100' : 'border-gray-200'}`}>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="font-semibold text-gray-900 text-sm truncate">{a.label || a.recipient_name}</p>
                        {a.is_default && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 shrink-0">UTAMA</span>}
                      </div>
                      <p className="text-xs text-gray-600">{a.recipient_name} · {a.phone || '—'}</p>
                      <p className="text-xs text-gray-500 mt-1">{addrLine(a)}</p>
                      <div className="flex gap-1 mt-3">
                        {!a.is_default && (
                          <button onClick={() => makeDefault(a)} className="p-1.5 rounded-md text-gray-400 hover:text-amber-600 hover:bg-amber-50" title="Jadikan alamat utama" aria-label="Jadikan alamat utama"><Star size={14} /></button>
                        )}
                        <button onClick={() => { setAddrEditId(a.id); setAddrForm({ recipient_name: a.recipient_name, phone: a.phone ?? '', address: a.address, city: a.city, province: a.province ?? '', postal_code: a.postal_code ?? '', label: a.label ?? '', is_default: a.is_default }); }} className="p-1.5 rounded-md text-gray-400 hover:text-blue-700 hover:bg-blue-50" title="Edit alamat" aria-label="Edit alamat"><Pencil size={14} /></button>
                        <button onClick={() => setDelAddr(a)} className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50" title="Hapus alamat" aria-label="Hapus alamat"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {addrForm && (
                <div className="mt-4 border-t border-gray-200 pt-4">
                  <p className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <MapPin size={14} className="text-blue-600" />
                    {addrEditId ? 'Edit alamat' : 'Alamat baru'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1"><Label>Nama penerima</Label><Input value={addrForm.recipient_name} onChange={(e) => setAddrForm({ ...addrForm, recipient_name: e.target.value })} placeholder="Siti Aminah" /></div>
                    <div className="space-y-1"><Label>No. HP</Label><Input value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} placeholder="0812…" /></div>
                    <div className="space-y-1 sm:col-span-2"><Label>Alamat lengkap</Label><Input value={addrForm.address} onChange={(e) => setAddrForm({ ...addrForm, address: e.target.value })} placeholder="Jl. Sudirman No. 5" /></div>
                    <div className="space-y-1"><Label>Kota</Label><Input value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} placeholder="Jakarta Selatan" /></div>
                    <div className="space-y-1"><Label>Provinsi</Label><Input value={addrForm.province} onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })} placeholder="DKI Jakarta" /></div>
                    <div className="space-y-1"><Label>Kode pos</Label><Input value={addrForm.postal_code} onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })} placeholder="12190" /></div>
                    <div className="space-y-1"><Label>Label (opsional)</Label><Input value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} placeholder="Rumah / Bengkel" /></div>
                    <label className="sm:col-span-2 flex items-center gap-2 text-sm text-gray-700">
                      <input type="checkbox" checked={!!addrForm.is_default} onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })} />
                      Jadikan alamat utama
                    </label>
                  </div>
                  <div className="flex justify-end gap-2 mt-4">
                    <Button variant="ghost" className="text-gray-700" onClick={() => { setAddrForm(null); setAddrEditId(null); }}>Batal</Button>
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600" onClick={saveAddress} disabled={busy}>
                      <Check size={15} /> {busy ? 'Menyimpan…' : addrEditId ? 'Simpan perubahan' : 'Simpan alamat'}
                    </Button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {delAddr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDelAddr(null)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
            <h3 className="font-bold text-gray-900 mb-2">Hapus alamat?</h3>
            <p className="text-sm text-gray-600 mb-1">"{delAddr.label || delAddr.recipient_name}" — {addrLine(delAddr)}</p>
            <p className="text-xs text-gray-500 mb-4">Alamat yang sudah dipakai order tidak dapat dihapus.</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" className="text-gray-700" onClick={() => setDelAddr(null)}>Batal</Button>
              <Button className="bg-red-600 hover:bg-red-700 text-white" disabled={busy} onClick={removeAddress}>Ya, hapus</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileShell />}>
      <ProfileInner />
    </Suspense>
  );
}