'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Tags, Package, Truck, Users, ClipboardList, Undo2, Plus, RefreshCw, Pencil, Power,
  Search, Eye, X, LogOut, Store, ShieldAlert, MapPin, Landmark, Ban, History, Lock, Printer,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { apiFetch } from '@/lib/api';
import AdminLogin from '@/components/AdminLogin';

const ROWS = 20;
const rupiah = (n: number) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const tgl = (iso: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
const arr = (res: any, key: string) => (Array.isArray(res) ? res : Array.isArray(res?.[key]) ? res[key] : []);
const addrLine = (a: any) => a ? [a.address, a.city, a.province, a.postal_code].filter(Boolean).join(', ') : '';
const isFinalStatus = (s: string) => s === 'cancelled' || s === 'delivered';

const ADVANCE_FLOW: Record<string, string[]> = { pending: ['paid'], paid: ['shipped'], shipped: ['delivered'], delivered: [], cancelled: [] };
const SM: Record<string, [string, string, string]> = {
  pending: ['MENUNGGU BAYAR', 'rgba(210,153,34,.2)', '#d29922'],
  paid: ['DIBAYAR', 'rgba(88,166,255,.2)', '#58a6ff'],
  shipped: ['DIKIRIM', 'rgba(188,140,255,.2)', '#bc8cff'],
  delivered: ['SELESAI', 'rgba(63,185,80,.2)', '#3fb950'],
  cancelled: ['DIBATALKAN', 'rgba(248,81,73,.2)', '#f85149'],
};
const RETURN_FLOW: Record<string, string[]> = { requested: ['approved', 'rejected'], approved: ['refunded', 'rejected'], refunded: [], rejected: [] };
const RM: Record<string, [string, string, string]> = {
  requested: ['DIAJUKAN', 'rgba(210,153,34,.2)', '#d29922'],
  approved: ['DISETUJUI', 'rgba(88,166,255,.2)', '#58a6ff'],
  refunded: ['DANA DIKIRIM', 'rgba(63,185,80,.2)', '#3fb950'],
  rejected: ['DITOLAK', 'rgba(248,81,73,.2)', '#f85149'],
};

const MENU = [
  { id: 'kategori', no: 1, label: 'Master Kategori', icon: Tags },
  { id: 'barang', no: 2, label: 'Master Barang', icon: Package },
  { id: 'ekspedisi', no: 3, label: 'Master Ekspedisi', icon: Truck },
  { id: 'customer', no: 4, label: 'Master Customer', icon: Users },
  { id: 'order', no: 5, label: 'Order dari Customer', icon: ClipboardList },
  { id: 'retur', no: 6, label: 'Retur & Refund', icon: Undo2 },
];
const TITLES: Record<string, string> = Object.fromEntries(MENU.map((m) => [m.id, m.label]));
const HEADS: Record<string, string[]> = {
  kategori: ['No', 'Actions', 'Nama Kategori', 'Deskripsi', 'Jml Produk'],
  barang: ['No', 'Actions', 'Kode SKU', 'Nama Barang', 'Kategori', 'Merk', 'Harga', 'Berat', 'Status'],
  ekspedisi: ['No', 'Actions', 'Nama', 'Tipe', 'Tarif Dasar', 'Tarif Wilayah'],
  customer: ['No', 'Actions', 'Nama', 'HP', 'Alamat', 'Email', 'Tgl Daftar', 'Order', 'Total Belanja'],
  order: ['No', 'Actions', 'No Order', 'Customer', 'Tanggal', 'Total', 'Status'],
  retur: ['No', 'Actions', 'No Order', 'Customer', 'Alasan', 'Rekening Refund', 'Status', 'Nominal Refund'],
};

const css = `
.mp{--bg:#2b2b2b;--p1:#313131;--p2:#3a3a3a;--p3:#434343;--ln:#6b6b6b;--tx:#ececec;--mu:#b5b5b5;--blue:#58a6ff;--green:#3fb950;--red:#f85149;--amber:#d29922;--violet:#bc8cff;min-height:100vh;background:var(--bg);color:var(--tx);font-size:14px}
.mp *{box-sizing:border-box}
.mp ::selection{background:rgba(88,166,255,.35)}
.mp ::-webkit-scrollbar{width:10px;height:10px}
.mp ::-webkit-scrollbar-track{background:var(--p1)}
.mp ::-webkit-scrollbar-thumb{background:#5a5a5a;border-radius:6px;border:2px solid var(--p1)}
.mp ::-webkit-scrollbar-thumb:hover{background:#6e6e6e}
.mp *{scrollbar-width:thin;scrollbar-color:#5a5a5a var(--p1)}
.mp :focus-visible{outline:2px solid var(--blue);outline-offset:1px}
.mp-top{display:flex;align-items:center;justify-content:space-between;padding:10px 18px;background:#262626;border-bottom:1px solid var(--ln);position:sticky;top:0;z-index:40}
.mp-brand{font-size:16px;font-weight:800;letter-spacing:.06em}
.mp-chip{font-size:10px;font-weight:800;letter-spacing:.14em;color:var(--blue);border:1px solid var(--blue);border-radius:999px;padding:3px 10px;margin-left:10px}
.mp-body{display:flex;gap:14px;padding:14px;align-items:flex-start}
.mp-side{width:256px;flex-shrink:0;border:1px solid var(--ln);border-radius:6px;background:var(--p1);padding:12px;position:sticky;top:64px;max-height:calc(100vh - 80px);overflow-y:auto}
.mp-profile{display:flex;gap:10px;align-items:center;border:1px solid var(--ln);border-radius:6px;background:var(--p2);padding:10px;margin-bottom:12px}
.mp-ava{width:38px;height:38px;border-radius:6px;background:linear-gradient(135deg,var(--blue),var(--violet));display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;flex-shrink:0}
.mp-item{display:flex;align-items:center;gap:9px;width:100%;text-align:left;padding:9px 10px;border:0;border-radius:5px;background:transparent;color:var(--mu);font-size:13.5px;cursor:pointer;margin-bottom:2px;transition:background .12s,color .12s}
.mp-item:hover{background:var(--p2);color:var(--tx)}
.mp-item.on{background:var(--p3);color:#fff;font-weight:700}
.mp-no{width:20px;height:20px;border-radius:4px;background:var(--p3);border:1px solid var(--ln);display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--mu);flex-shrink:0}
.mp-item.on .mp-no{background:var(--blue);border-color:var(--blue);color:#fff}
.mp-main{flex:1;min-width:0;border:1px solid var(--ln);border-radius:6px;background:var(--p1);padding:16px;animation:mpF .28s ease both}
@keyframes mpF{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.mp-title{font-size:17px;font-weight:600;padding-bottom:10px;border-bottom:1px solid var(--ln);margin-bottom:14px}
.mp-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.mp-ib{width:34px;height:32px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:var(--p2);cursor:pointer;border:1px solid var(--ln);color:var(--mu)}
.mp-ib:hover{filter:brightness(1.25)}
.mp-ib.add{border-color:var(--green);color:var(--green)}
.mp-ib.ref{border-color:var(--blue);color:var(--blue)}
.mp-in{background:var(--p2);border:1px solid var(--ln);color:var(--tx);border-radius:6px;padding:7px 10px;font-size:13px;width:100%}
.mp-in:focus{border-color:var(--blue);outline:none}
.mp-search{position:relative;flex:1;max-width:320px}
.mp-search svg{position:absolute;left:9px;top:50%;transform:translateY(-50%);color:var(--mu)}
.mp-search .mp-in{padding-left:30px}
.mp-tbl{width:100%;border-collapse:collapse;border:1px solid var(--ln)}
.mp-tbl th{background:var(--p2);color:#fff;text-align:left;font-size:12.5px;font-weight:700;padding:9px 10px;border:1px solid var(--ln)}
.mp-tbl td{padding:8px 10px;border:1px solid var(--ln);font-size:13px}
.mp-tbl tbody tr:nth-child(odd){background:var(--p2)}
.mp-tbl tbody tr:nth-child(even){background:var(--p3)}
.mp-tbl tbody tr:hover{background:#4b4b4b}
.mp-edit{display:inline-flex;align-items:center;justify-content:center;background:var(--blue);color:#fff;border:0;border-radius:6px;padding:6px 24px;cursor:pointer}
.mp-edit:hover{filter:brightness(1.12)}
.mp-del{display:inline-flex;align-items:center;gap:6px;background:var(--red);color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:12px;font-weight:700}
.mp-del:hover{filter:brightness(1.12)}
.mp-tog{display:inline-flex;align-items:center;justify-content:center;width:30px;height:28px;border-radius:6px;border:1px solid var(--ln);background:var(--p2);cursor:pointer;color:var(--mu)}
.mp-tog.on{color:var(--green);border-color:var(--green)}
.mp-pag{display:flex;gap:6px;justify-content:center;align-items:center;margin-top:14px;flex-wrap:wrap}
.mp-pg{min-width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border-radius:5px;background:var(--p2);border:1px solid var(--ln);color:var(--mu);font-size:12.5px;cursor:pointer}
.mp-pg.on{background:var(--p3);color:#fff;border-color:#9a9a9a;font-weight:700}
.mp-pg:disabled{opacity:.4;cursor:not-allowed}
.mp-modal{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:16px}
.mp-mask{position:absolute;inset:0;background:rgba(0,0,0,.55)}
.mp-card{position:relative;background:var(--p1);border:1px solid var(--ln);border-radius:8px;width:100%;max-width:520px;max-height:88vh;overflow-y:auto;box-shadow:0 20px 50px rgba(0,0,0,.5);animation:mpP .18s ease both}
.mp-card.wide{max-width:720px}
@keyframes mpP{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
.mp-chead{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--ln);font-weight:700}
.mp-cbody{padding:16px;display:flex;flex-direction:column;gap:12px}
.mp-lbl{font-size:12px;color:var(--mu);margin-bottom:4px;display:block}
.mp-btn{border-radius:6px;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer;border:1px solid var(--ln);background:var(--p2);color:var(--tx)}
.mp-btn:hover{filter:brightness(1.15)}
.mp-btn.primary{background:var(--blue);border-color:var(--blue);color:#fff}
.mp-btn.danger{background:var(--red);border-color:var(--red);color:#fff}
.mp-btn:disabled{opacity:.5;cursor:not-allowed}
.mp-chip2{font-size:11px;border:1px solid var(--ln);border-radius:999px;padding:2px 8px;color:var(--mu)}
.mp-badge{font-size:11px;font-weight:700;border-radius:999px;padding:3px 9px;white-space:nowrap}
.mp-toast{position:fixed;right:16px;bottom:16px;z-index:99;background:#1f1f1f;border:1px solid var(--ln);border-radius:8px;padding:10px 14px;font-size:13px;box-shadow:0 10px 30px rgba(0,0,0,.5);display:flex;gap:12px;align-items:center;animation:mpF .2s ease both}
.mp-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mp-sec{border:1px solid var(--ln);border-radius:6px;padding:10px;background:var(--p2)}
.mp-sect{font-size:11px;font-weight:800;letter-spacing:.08em;color:var(--mu);margin-bottom:8px}
.mp-mono{font-family:ui-monospace,Consolas,monospace}
.mp-sk{background:linear-gradient(90deg,var(--p2) 25%,#454545 50%,var(--p2) 75%);background-size:800px 100%;animation:mpK 1.3s infinite linear;border-radius:4px;height:14px}
@keyframes mpK{from{background-position:-400px 0}to{background-position:400px 0}}
@media(max-width:900px){.mp-body{flex-direction:column}.mp-side{width:100%;position:static;max-height:none;display:flex;flex-wrap:wrap;gap:4px}.mp-profile{width:100%}.mp-item{width:auto}}
`;

export default function AdminPage() {
  const { user, loading, logout } = useAuth();
  const [view, setView] = useState('kategori');
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [busy, setBusy] = useState(false);
  const [cats, setCats] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [returns, setReturns] = useState<any[]>([]);
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [form, setForm] = useState<{ kind: string; item: any } | null>(null);
  const [detail, setDetail] = useState<{ kind: 'order' | 'customer' | 'retur' | 'cancel'; item: any } | null>(null);
  const [ship, setShip] = useState('');
  const [refund, setRefund] = useState('');
  const [retNote, setRetNote] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  const say = (msg: string, undo?: () => void) => {
    setToast({ msg, undo });
    setTimeout(() => setToast((t) => (t && t.msg === msg ? null : t)), 4200);
  };
  const token = typeof window !== 'undefined' ? getToken() : null;
  const H: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const openCancel = (o: any) => { setDetail({ kind: 'cancel', item: o }); setCancelReason(''); };
  const openLabel = (o: any) => window.open(`/admin/print-label/${o.id}`, '_blank');

  const load = () => {
    if (!token) return;
    setLoadingData(true);
    setError('');
    Promise.all([
      apiFetch<any>('/api/admin/categories', { headers: H }).catch(() => apiFetch<any>('/api/categories')),
      apiFetch<any>('/api/admin/brands', { headers: H }).catch(() => apiFetch<any>('/api/brands')),
      apiFetch<any>('/api/admin/couriers', { headers: H }).catch(() => apiFetch<any>('/api/couriers')),
      apiFetch<any>('/api/admin/products?page=1&limit=300', { headers: H }).catch(() => apiFetch<any>('/api/products?page=1&limit=300')),
      apiFetch<any>('/api/admin/users', { headers: H }),
      apiFetch<any>('/api/admin/orders?page=1&limit=300', { headers: H }),
      apiFetch<any>('/api/admin/returns', { headers: H }).catch(() => ({ returns: [] })),
    ]).then(([c, b, k, p, u, o, rt]) => {
      const cs = arr(u, 'users');
      const byId = new Map(cs.map((x: any) => [x.id, x]));
      setCats(arr(c, 'categories'));
      setBrands(arr(b, 'brands'));
      setCouriers(arr(k, 'couriers'));
      setProducts(arr(p, 'products'));
      setCustomers(cs);
      setOrders(arr(o, 'orders').map((ord: any) => ({ ...ord, users: ord.users ?? byId.get(ord.user_id) ?? null })));
      setReturns(arr(rt, 'returns'));
    }).catch((e) => setError(e.message)).finally(() => setLoadingData(false));
  };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);
  useEffect(() => { setPage(1); }, [q, view, from, to]);

  useEffect(() => {
    if (detail?.kind === 'order' && token) {
      apiFetch<any>(`/api/admin/orders/${detail.item.id}/history`, { headers: H })
        .then((r) => setOrderHistory(arr(r, 'history')))
        .catch(() => setOrderHistory([]));
    } else {
      setOrderHistory([]);
    }
  }, [detail, token]);

  const call = async (method: string, path: string, body?: any, okMsg?: string) => {
    setBusy(true);
    try {
      await apiFetch(path, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
      if (okMsg) say(okMsg);
      load();
      return true;
    } catch (e: any) {
      say(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (p: any) => {
    const next = !p.is_active;
    setProducts((s) => s.map((x) => (x.id === p.id ? { ...x, is_active: next } : x)));
    const ok = await call('PUT', `/api/admin/products/${p.id}`, { is_active: next });
    if (!ok) {
      setProducts((s) => s.map((x) => (x.id === p.id ? { ...x, is_active: p.is_active } : x)));
      return;
    }
    say(next ? `${p.name} dinonaktifkan` : `${p.name} diaktifkan`, () => toggleActive({ ...p, is_active: next }));
  };

  const changeStatus = async (o: any, s: string) => {
    if (isFinalStatus(o.status)) { say('Order sudah final — tidak dapat diubah.'); return; }
    const prev = o.status;
    setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, status: s } : x)));
    setDetail((d) => (d && d.item.id === o.id ? { ...d, item: { ...d.item, status: s } } : d));
    const ok = await call('PUT', `/api/admin/orders/${o.id}/status`, { status: s });
    if (!ok) {
      setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, status: prev } : x)));
      setDetail((d) => (d && d.item.id === o.id ? { ...d, item: { ...d.item, status: prev } } : d));
      return;
    }
    say(`Status ${o.order_number} → ${SM[s][0]}`);
    apiFetch<any>(`/api/admin/orders/${o.id}/history`, { headers: H }).then((r) => setOrderHistory(arr(r, 'history'))).catch(() => {});
  };

  const changeReturn = async (ret: any, s: string) => {
    const body: any = { status: s, notes: retNote.trim() || undefined };
    if (s === 'approved' || s === 'refunded') body.refund_amount = Number(refund) || 0;
    const ok = await call('PUT', `/api/admin/returns/${ret.id}/status`, body, `Retur → ${RM[s][0]}`);
    if (ok) setDetail(null);
  };

  const doCancelOrder = async () => {
    if (!detail || detail.kind !== 'cancel') return;
    if (!cancelReason.trim()) return;
    const ok = await call('PUT', `/api/admin/orders/${detail.item.id}/cancel`, { reason: cancelReason.trim() }, `Order ${detail.item.order_number} dibatalkan`);
    if (ok) { setDetail(null); setCancelReason(''); }
  };

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const has = (...vals: any[]) => !s || vals.some((v) => String(v ?? '').toLowerCase().includes(s));
    let list: any[] = [];
    if (view === 'kategori') list = cats.filter((c) => has(c.name, c.description));
    if (view === 'barang') list = products.filter((p) => !p.deleted_at && has(p.name, p.sku, p.categories?.name, p.brands?.name));
    if (view === 'ekspedisi') list = couriers.filter((k) => has(k.name, k.type));
    if (view === 'customer') list = customers.filter((c) => has(c.full_name, c.phone, c.email, addrLine(c.primary_address ?? (c.addresses ?? [])[0])));
    if (view === 'retur') list = returns.filter((x) => has(x.orders?.order_number, x.users_returns_user_idTousers?.full_name, x.reason, x.bank_name, x.bank_account));
    if (view === 'order') {
      list = orders.filter((o) => has(o.order_number, o.users?.full_name, o.users?.phone));
      if (from) list = list.filter((o) => new Date(o.created_at) >= new Date(`${from}T00:00:00`));
      if (to) list = list.filter((o) => new Date(o.created_at) <= new Date(`${to}T23:59:59`));
      list = [...list].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    }
    return list;
  }, [view, q, cats, couriers, products, customers, orders, returns, from, to]);

  const pages = Math.max(1, Math.ceil(filtered.length / ROWS));
  const safePage = Math.min(page, pages);
  const rows = filtered.slice((safePage - 1) * ROWS, safePage * ROWS);
  const no = (i: number) => (safePage - 1) * ROWS + i + 1;

  if (loading) {
    return <div className="mp" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><style>{css}</style><p style={{ color: 'var(--mu)' }}>Memuat…</p></div>;
  }
  if (!user) {
    return (<><style>{css}</style><AdminLogin /></>);
  }
  if (user.role !== 'admin') {
    return (
      <div className="mp" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <style>{css}</style>
        <div className="mp-card" style={{ maxWidth: 400, padding: 24, textAlign: 'center' }}>
          <ShieldAlert size={36} style={{ color: 'var(--red)', margin: '0 auto 12px' }} />
          <h1 style={{ fontWeight: 800, marginBottom: 6 }}>Akses Ditolak</h1>
          <p style={{ color: 'var(--mu)', fontSize: 13, marginBottom: 16 }}>Halaman ini khusus admin.</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <Link href="/" className="mp-btn"><Store size={14} /> Ke Toko</Link>
            <button className="mp-btn" style={{ color: 'var(--red)' }} onClick={logout}>Ganti Akun</button>
          </div>
        </div>
      </div>
    );
  }

  const editBtn = (fn: () => void) => <button className="mp-edit" onClick={fn} aria-label="Edit"><Pencil size={14} /></button>;
  const eyeBtn = (fn: () => void) => <button className="mp-edit" onClick={fn} aria-label="Lihat detail"><Eye size={14} /></button>;

  const renderRows = () => {
    if (view === 'kategori') return rows.map((c, i) => (
      <tr key={c.id}>
        <td style={{ width: 40 }}>{no(i)}</td>
        <td style={{ width: 110 }}>{editBtn(() => setForm({ kind: 'kategori', item: c }))}</td>
        <td>{c.name}</td>
        <td style={{ color: 'var(--mu)' }}>{c.description ?? '—'}</td>
        <td style={{ width: 90 }}>{c._count?.products ?? 0}</td>
      </tr>
    ));
    if (view === 'barang') return rows.map((p, i) => (
      <tr key={p.id}>
        <td style={{ width: 40 }}>{no(i)}</td>
        <td style={{ width: 130 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {editBtn(() => setForm({ kind: 'barang', item: p }))}
            <button className={`mp-tog ${p.is_active ? 'on' : ''}`} title={p.is_active ? 'Nonaktifkan (tidak dijual lagi)' : 'Aktifkan lagi'} onClick={() => toggleActive(p)} aria-label="Toggle aktif"><Power size={14} /></button>
          </div>
        </td>
        <td className="mp-mono">{p.sku}</td>
        <td>{p.name}</td>
        <td style={{ color: 'var(--mu)' }}>{p.categories?.name ?? '—'}</td>
        <td style={{ color: 'var(--mu)' }}>{p.brands?.name ?? '—'}</td>
        <td style={{ fontWeight: 700 }}>{rupiah(p.price)}</td>
        <td>{p.weight}g</td>
        <td><span className="mp-badge" style={p.is_active ? { background: 'rgba(63,185,80,.2)', color: '#3fb950' } : { background: 'rgba(181,181,181,.15)', color: 'var(--mu)' }}>{p.is_active ? 'AKTIF' : 'NONAKTIF'}</span></td>
      </tr>
    ));
    if (view === 'ekspedisi') return rows.map((k, i) => {
      const rs = Array.isArray(k.rates) ? k.rates : [];
      return (
        <tr key={k.id}>
          <td style={{ width: 40 }}>{no(i)}</td>
          <td style={{ width: 110 }}>{editBtn(() => setForm({ kind: 'ekspedisi', item: k }))}</td>
          <td>{k.name}</td>
          <td style={{ color: 'var(--mu)' }}>{k.type}</td>
          <td style={{ fontWeight: 700 }}>{rupiah(k.price_per_kg)}/kg</td>
          <td>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {rs.length === 0 ? <span style={{ color: 'var(--mu)' }}>—</span> : rs.slice(0, 3).map((rr: any, idx: number) => (
                <span key={idx} className="mp-chip2">{rr.province} {rupiah(rr.price_per_kg)}</span>
              ))}
              {rs.length > 3 && <span className="mp-chip2">+{rs.length - 3}</span>}
            </div>
          </td>
        </tr>
      );
    });
    if (view === 'customer') return rows.map((c, i) => {
      const primary = c.primary_address ?? (c.addresses ?? [])[0] ?? null;
      const extra = Math.max(0, (c.addresses ?? []).length - 1);
      return (
        <tr key={c.id}>
          <td style={{ width: 40 }}>{no(i)}</td>
          <td style={{ width: 110 }}>{eyeBtn(() => setDetail({ kind: 'customer', item: c }))}</td>
          <td>{c.full_name}</td>
          <td className="mp-mono">{c.phone}</td>
          <td style={{ maxWidth: 260 }}>
            {primary ? (
              <span title={addrLine(primary)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--mu)' }}>
                <MapPin size={12} style={{ color: 'var(--blue)', flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{addrLine(primary)}</span>
                {extra > 0 && <span className="mp-chip2">+{extra}</span>}
              </span>
            ) : (
              <span style={{ color: 'var(--mu)' }}>Belum ada alamat</span>
            )}
          </td>
          <td style={{ color: 'var(--mu)' }}>{c.email ?? '—'}</td>
          <td style={{ color: 'var(--mu)' }}>{tgl(c.created_at)}</td>
          <td>{c.order_count}</td>
          <td style={{ fontWeight: 700 }}>{rupiah(c.total_spent)}</td>
        </tr>
      );
    });
    if (view === 'retur') return rows.map((x, i) => {
      const m = RM[x.status] ?? [x.status, 'rgba(181,181,181,.15)', '#b5b5b5'];
      return (
        <tr key={x.id}>
          <td style={{ width: 40 }}>{no(i)}</td>
          <td style={{ width: 110 }}>{eyeBtn(() => { setDetail({ kind: 'retur', item: x }); setRefund(String(x.refund_amount ?? 0)); setRetNote(x.notes ?? ''); })}</td>
          <td className="mp-mono" style={{ fontWeight: 700, color: 'var(--blue)' }}>{x.orders?.order_number ?? '—'}</td>
          <td>{x.users_returns_user_idTousers?.full_name ?? '—'}</td>
          <td style={{ maxWidth: 220, color: 'var(--mu)' }}><span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={x.reason}>{x.reason}</span></td>
          <td className="mp-mono" style={{ fontSize: 12 }}>{x.bank_name} · {x.bank_account}</td>
          <td><span className="mp-badge" style={{ background: m[1], color: m[2] }}>{m[0]}</span></td>
          <td style={{ fontWeight: 700 }}>{Number(x.refund_amount) > 0 ? rupiah(x.refund_amount) : '—'}</td>
        </tr>
      );
    });
    return rows.map((o, i) => {
      const s = SM[o.status] ?? [o.status, 'rgba(181,181,181,.15)', '#b5b5b5'];
      return (
        <tr key={o.id}>
          <td style={{ width: 40 }}>{no(i)}</td>
          <td style={{ width: 170 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {eyeBtn(() => { setDetail({ kind: 'order', item: o }); setShip(String(o.shipping_cost ?? 0)); })}
              {o.status === 'pending' && (
                <button className="mp-del" title="Batalkan order (wajib alasan)" aria-label="Batalkan order" onClick={() => openCancel(o)}>
                  <Ban size={13} /> Batal
                </button>
              )}
            </div>
          </td>
          <td className="mp-mono" style={{ fontWeight: 700, color: 'var(--blue)' }}>{o.order_number}</td>
          <td>{o.users?.full_name ?? '—'}</td>
          <td style={{ color: 'var(--mu)' }}>{tgl(o.created_at)}</td>
          <td style={{ fontWeight: 700 }}>{rupiah(o.total_amount)}</td>
          <td><span className="mp-badge" style={{ background: s[1], color: s[2] }}>{s[0]}</span></td>
        </tr>
      );
    });
  };

  const nums: number[] = [];
  for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - safePage) <= 2) nums.push(p);

  return (
    <div className="mp">
      <style>{css}</style>

      <div className="mp-top">
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span className="mp-brand">SPAREPARTKU · ADMIN</span>
          <span className="mp-chip">ADMIN</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/" className="mp-ib" title="Lihat toko" aria-label="Lihat toko"><Store size={15} /></Link>
          <button className="mp-ib" title="Logout" onClick={logout} aria-label="Logout"><LogOut size={15} /></button>
        </div>
      </div>

      <div className="mp-body">
        <aside className="mp-side">
          <div className="mp-profile">
            <div className="mp-ava">{user.full_name.charAt(0)}</div>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontWeight: 800, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.full_name}</p>
              <p style={{ fontSize: 10, color: 'var(--mu)', letterSpacing: '.1em' }}>ADMIN</p>
            </div>
          </div>
          {MENU.map((m) => {
            const Icon = m.icon;
            return (
              <button key={m.id} className={`mp-item ${view === m.id ? 'on' : ''}`} onClick={() => { setView(m.id); setQ(''); }}>
                <span className="mp-no">{m.no}</span>
                <Icon size={15} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="mp-main">
          <h1 className="mp-title">{TITLES[view]}</h1>

          <div className="mp-bar">
            {view !== 'order' && view !== 'customer' && view !== 'retur' && (
              <button className="mp-ib add" title="Tambah data" onClick={() => setForm({ kind: view, item: null })} aria-label="Tambah data"><Plus size={16} /></button>
            )}
            <button className="mp-ib ref" title="Refresh" onClick={load} aria-label="Refresh"><RefreshCw size={15} /></button>
            <div className="mp-search">
              <Search size={14} />
              <input className="mp-in" placeholder="Cari…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {view === 'order' && (
              <>
                <input className="mp-in" style={{ width: 150 }} type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Dari tanggal" />
                <input className="mp-in" style={{ width: 150 }} type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Sampai tanggal" />
              </>
            )}
          </div>

          {error && (
            <div className="mp-sec" style={{ borderColor: 'var(--red)', color: 'var(--red)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, fontSize: 13 }}>
              <span>{error}</span>
              <button className="mp-btn" onClick={load}>Coba lagi</button>
            </div>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table className="mp-tbl">
              <thead><tr>{HEADS[view].map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {loadingData ? (
                  [...Array(6)].map((_, i) => (
                    <tr key={i}>{HEADS[view].map((h, j) => <td key={h}><div className="mp-sk" style={{ width: j === 0 ? 20 : '80%' }} /></td>)}</tr>
                  ))
                ) : rows.length === 0 ? (
                  <tr><td colSpan={HEADS[view].length} style={{ textAlign: 'center', padding: 36, color: 'var(--mu)' }}>Tidak ada data.</td></tr>
                ) : renderRows()}
              </tbody>
            </table>
          </div>

          {!loadingData && (
            <div className="mp-pag">
              <button className="mp-pg" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>‹</button>
              {nums.map((p, i) => (
                <span key={p} style={{ display: 'inline-flex', gap: 6 }}>
                  {i > 0 && nums[i - 1] !== p - 1 && <span style={{ color: 'var(--mu)' }}>…</span>}
                  <button className={`mp-pg ${p === safePage ? 'on' : ''}`} onClick={() => setPage(p)}>{p}</button>
                </span>
              ))}
              <button className="mp-pg" disabled={safePage >= pages} onClick={() => setPage(safePage + 1)}>›</button>
              <span style={{ color: 'var(--mu)', fontSize: 12, marginLeft: 8 }}>{filtered.length} data · {ROWS}/halaman</span>
            </div>
          )}
        </main>
      </div>

      {form && (
        <FormModal
          form={form}
          cats={cats}
          brands={brands}
          busy={busy}
          onClose={() => setForm(null)}
          onSave={async (kind: string, id: string | null, payload: any) => {
            const base: Record<string, string> = { kategori: '/api/admin/categories', ekspedisi: '/api/admin/couriers', barang: '/api/admin/products' };
            const ok = await call(id ? 'PUT' : 'POST', id ? `${base[kind]}/${id}` : base[kind], payload, 'Data tersimpan');
            if (ok) setForm(null);
          }}
        />
      )}

      {detail?.kind === 'cancel' && (
        <div className="mp-modal">
          <div className="mp-mask" onClick={() => setDetail(null)} />
          <div className="mp-card">
            <div className="mp-chead">
              <span style={{ color: 'var(--red)' }}>Batalkan Order</span>
              <button className="mp-ib" onClick={() => setDetail(null)} aria-label="Tutup"><X size={15} /></button>
            </div>
            <div className="mp-cbody">
              <div className="mp-sec">
                <p className="mp-sect">DETAIL ORDER</p>
                <p className="mp-mono" style={{ fontWeight: 700, color: 'var(--blue)' }}>{detail.item.order_number}</p>
                <p style={{ fontSize: 13, marginTop: 4 }}>Customer: <strong>{detail.item.users?.full_name ?? '—'}</strong> · <span className="mp-mono">{detail.item.users?.phone ?? ''}</span></p>
                <p style={{ fontSize: 13, marginTop: 2 }}>Total: <strong>{rupiah(detail.item.total_amount)}</strong> · {tgl(detail.item.created_at)}</p>
              </div>
              <div>
                <span className="mp-lbl">Alasan pembatalan (wajib diisi)</span>
                <textarea
                  className="mp-in"
                  rows={4}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Contoh: customer tidak merespon konfirmasi, stok habis, alamat tidak terjangkau kurir…"
                  autoFocus
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button className="mp-btn" onClick={() => setDetail(null)}>Tutup</button>
                <button className="mp-btn danger" disabled={busy || !cancelReason.trim()} onClick={doCancelOrder}>
                  {busy ? 'Membatalkan…' : 'Ya, Batalkan Order'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {detail?.kind === 'order' && (
        <div className="mp-modal">
          <div className="mp-mask" onClick={() => setDetail(null)} />
          <div className="mp-card wide">
            <div className="mp-chead">
              <span className="mp-mono" style={{ color: 'var(--blue)' }}>{detail.item.order_number}</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button className="mp-btn" onClick={() => openLabel(detail.item)} title="Cetak label pengiriman 100x150mm">
                  <Printer size={13} style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} /> Cetak Label
                </button>
                <button className="mp-ib" onClick={() => setDetail(null)} aria-label="Tutup"><X size={15} /></button>
              </div>
            </div>
            <div className="mp-cbody">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mp-badge" style={{ background: (SM[detail.item.status] ?? ['', 'rgba(181,181,181,.15)', '#b5b5b5'])[1], color: (SM[detail.item.status] ?? ['', '', '#b5b5b5'])[2] }}>{(SM[detail.item.status] ?? [detail.item.status])[0]}</span>
                <span style={{ fontSize: 18, fontWeight: 800 }}>{rupiah(detail.item.total_amount)}</span>
              </div>

              {isFinalStatus(detail.item.status) && (
                <div className="mp-sec" style={{ borderColor: detail.item.status === 'cancelled' ? 'var(--red)' : 'var(--green)' }}>
                  <p className="mp-sect" style={{ display: 'flex', alignItems: 'center', gap: 6, color: detail.item.status === 'cancelled' ? 'var(--red)' : 'var(--green)' }}>
                    <Lock size={12} /> ORDER FINAL — TIDAK DAPAT DIUBAH
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--mu)' }}>
                    {detail.item.status === 'cancelled'
                      ? 'Order dibatalkan. Seluruh data terkunci untuk keperluan audit.'
                      : 'Order selesai & pembayaran lunas. Seluruh data terkunci untuk keperluan audit.'}
                  </p>
                </div>
              )}

              {orderHistory.length > 0 && (
                <div className="mp-sec">
                  <p className="mp-sect" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><History size={12} /> RIWAYAT PERUBAHAN STATUS</p>
                  {orderHistory.map((h: any, idx: number) => (
                    <div key={h.id} style={{ padding: '6px 0', borderBottom: idx < orderHistory.length - 1 ? '1px solid var(--ln)' : 'none' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <p style={{ fontSize: 12, color: 'var(--mu)' }}>
                          {h.old_status ? `${SM[h.old_status]?.[0] || h.old_status} → ` : 'Order dibuat → '}
                          <strong style={{ color: 'var(--tx)' }}>{SM[h.new_status]?.[0] || h.new_status}</strong>
                        </p>
                        <span style={{ fontSize: 11, color: 'var(--mu)' }}>{tgl(h.changed_at)}</span>
                      </div>
                      {h.notes && <p style={{ fontSize: 12, color: 'var(--amber)', marginTop: 4, fontStyle: 'italic' }}>📝 {h.notes}</p>}
                    </div>
                  ))}
                </div>
              )}

              {!isFinalStatus(detail.item.status) && (ADVANCE_FLOW[detail.item.status] ?? []).length > 0 && (
                <div className="mp-sec">
                  <p className="mp-sect">UBAH STATUS (TRANSISI MAJU)</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(ADVANCE_FLOW[detail.item.status] ?? []).map((s) => (
                      <button key={s} className="mp-btn" disabled={busy} style={{ background: 'var(--blue)', borderColor: 'var(--blue)', color: '#fff' }} onClick={() => changeStatus(detail.item, s)}>
                        → {SM[s][0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {detail.item.status === 'pending' && (
                <div className="mp-sec" style={{ borderColor: 'var(--red)' }}>
                  <p className="mp-sect" style={{ color: 'var(--red)' }}>PEMBATALAN</p>
                  <p style={{ fontSize: 12, color: 'var(--mu)', marginBottom: 8 }}>Pembatalan wajib disertai alasan dan tercatat di riwayat status.</p>
                  <button className="mp-btn danger" onClick={() => openCancel(detail.item)}>
                    <Ban size={13} style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} /> Batalkan Order…
                  </button>
                </div>
              )}

              {!isFinalStatus(detail.item.status) && (
                <div className="mp-sec">
                  <p className="mp-sect">ONGKIR (OVERRIDE BILA REAL BERBEDA)</p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="mp-in" type="number" value={ship} onChange={(e) => setShip(e.target.value)} />
                    <button className="mp-btn" disabled={busy} onClick={async () => { const ok = await call('PUT', `/api/admin/orders/${detail.item.id}/shipping`, { shipping_cost: Number(ship) || 0 }, 'Ongkir diperbarui'); if (ok) setDetail(null); }}>Simpan</button>
                  </div>
                </div>
              )}

              <div className="mp-sec">
                <p className="mp-sect">ITEM</p>
                {(detail.item.order_items ?? []).map((i: any) => (
                  <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '5px 0', borderBottom: '1px solid var(--ln)' }}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontWeight: 600 }}>{i.product_name}</p>
                      <p className="mp-mono" style={{ fontSize: 11, color: 'var(--mu)' }}>{i.sku} · {i.quantity} × {rupiah(i.unit_price)}</p>
                    </div>
                    <p style={{ fontWeight: 700 }}>{rupiah(i.subtotal)}</p>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, color: 'var(--mu)', fontSize: 13 }}><span>Subtotal</span><span>{rupiah(detail.item.subtotal)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--mu)', fontSize: 13 }}><span>Ongkir</span><span>{rupiah(detail.item.shipping_cost)}</span></div>
              </div>
              {detail.item.addresses && (
                <div className="mp-sec">
                  <p className="mp-sect">ALAMAT PENGIRIMAN ORDER</p>
                  <p style={{ fontWeight: 600 }}>{detail.item.addresses.recipient_name} · {detail.item.addresses.phone}</p>
                  <p style={{ fontSize: 12, color: 'var(--mu)', marginTop: 4 }}>{addrLine(detail.item.addresses)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {detail?.kind === 'retur' && (
        <div className="mp-modal">
          <div className="mp-mask" onClick={() => setDetail(null)} />
          <div className="mp-card wide">
            <div className="mp-chead">
              <span>Retur · <span className="mp-mono" style={{ color: 'var(--blue)' }}>{detail.item.orders?.order_number}</span></span>
              <button className="mp-ib" onClick={() => setDetail(null)} aria-label="Tutup"><X size={15} /></button>
            </div>
            <div className="mp-cbody">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="mp-badge" style={{ background: (RM[detail.item.status] ?? ['', 'rgba(181,181,181,.15)', '#b5b5b5'])[1], color: (RM[detail.item.status] ?? ['', '', '#b5b5b5'])[2] }}>{(RM[detail.item.status] ?? [detail.item.status])[0]}</span>
                <span style={{ fontSize: 12, color: 'var(--mu)' }}>Diajukan {tgl(detail.item.created_at)}</span>
              </div>
              <div className="mp-sec">
                <p className="mp-sect">CUSTOMER</p>
                <p style={{ fontWeight: 600 }}>{detail.item.users_returns_user_idTousers?.full_name ?? '—'} · <span className="mp-mono">{detail.item.users_returns_user_idTousers?.phone ?? ''}</span></p>
              </div>
              <div className="mp-sec">
                <p className="mp-sect">ALASAN RETUR</p>
                <p style={{ fontSize: 13 }}>{detail.item.reason}</p>
              </div>
              <div className="mp-sec" style={{ borderColor: 'var(--violet)' }}>
                <p className="mp-sect" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Landmark size={12} /> REKENING REFUND CUSTOMER</p>
                <p style={{ fontWeight: 700, fontSize: 15 }}>{detail.item.bank_name}</p>
                <p className="mp-mono" style={{ fontSize: 18, fontWeight: 800, color: 'var(--violet)', letterSpacing: '.04em' }}>{detail.item.bank_account}</p>
                <p style={{ fontSize: 12, color: 'var(--mu)', marginTop: 2 }}>a.n. {detail.item.account_holder}</p>
              </div>
              {(RETURN_FLOW[detail.item.status] ?? []).length > 0 && (
                <>
                  <div className="mp-sec">
                    <p className="mp-sect">NOMINAL REFUND (Rp)</p>
                    <input className="mp-in mp-mono" type="number" value={refund} onChange={(e) => setRefund(e.target.value)} />
                    <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 6 }}>Total order: {rupiah(detail.item.orders?.total_amount ?? 0)}. Isi sesuai nominal yang akan ditransfer.</p>
                  </div>
                  <div className="mp-sec">
                    <p className="mp-sect">CATATAN ADMIN (OPSIONAL)</p>
                    <input className="mp-in" value={retNote} onChange={(e) => setRetNote(e.target.value)} placeholder="mis. dana ditransfer via BCA batch sore" />
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(RETURN_FLOW[detail.item.status] ?? []).map((s) => (
                      <button key={s} className="mp-btn" disabled={busy}
                        style={s === 'rejected' ? { color: 'var(--red)' } : s === 'refunded' ? { background: 'var(--green)', borderColor: 'var(--green)', color: '#0a0e13' } : { background: 'var(--blue)', borderColor: 'var(--blue)', color: '#fff' }}
                        onClick={() => changeReturn(detail.item, s)}>
                        → {RM[s][0]}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {detail.item.notes && (
                <div className="mp-sec">
                  <p className="mp-sect">CATATAN TERSIMPAN</p>
                  <p style={{ fontSize: 13, color: 'var(--mu)' }}>{detail.item.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {detail?.kind === 'customer' && (
        <div className="mp-modal">
          <div className="mp-mask" onClick={() => setDetail(null)} />
          <div className="mp-card">
            <div className="mp-chead">
              <span>{detail.item.full_name}</span>
              <button className="mp-ib" onClick={() => setDetail(null)} aria-label="Tutup"><X size={15} /></button>
            </div>
            <div className="mp-cbody">
              <div className="mp-grid2">
                <div className="mp-sec"><p className="mp-sect">TOTAL ORDER</p><p style={{ fontSize: 20, fontWeight: 800 }}>{detail.item.order_count}</p></div>
                <div className="mp-sec"><p className="mp-sect">TOTAL BELANJA</p><p style={{ fontSize: 20, fontWeight: 800, color: 'var(--blue)' }}>{rupiah(detail.item.total_spent)}</p></div>
              </div>
              <div className="mp-sec">
                <p className="mp-sect">ALAMAT TERDAFTAR</p>
                {(detail.item.addresses ?? []).length === 0 ? (
                  <p style={{ color: 'var(--mu)', fontSize: 13, textAlign: 'center', padding: 12 }}>Customer belum menyimpan alamat.</p>
                ) : (detail.item.addresses ?? []).map((a: any) => (
                  <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--ln)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                      <p style={{ fontWeight: 600, fontSize: 13 }}>{a.label || a.recipient_name}</p>
                      {a.is_default && <span className="mp-badge" style={{ background: 'rgba(88,166,255,.2)', color: '#58a6ff' }}>UTAMA</span>}
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--mu)', marginTop: 2 }}>{a.recipient_name} · {a.phone || '—'}</p>
                    <p style={{ fontSize: 12, color: 'var(--mu)', marginTop: 2, display: 'flex', gap: 6 }}>
                      <MapPin size={12} style={{ flexShrink: 0, marginTop: 2, color: 'var(--blue)' }} />
                      {addrLine(a)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mp-sec">
                <p className="mp-sect">RIWAYAT ORDER</p>
                {orders.filter((o) => o.user_id === detail.item.id || o.users?.phone === detail.item.phone).length === 0 ? (
                  <p style={{ color: 'var(--mu)', fontSize: 13, textAlign: 'center', padding: 16 }}>Belum ada order.</p>
                ) : orders.filter((o) => o.user_id === detail.item.id || o.users?.phone === detail.item.phone).map((o) => {
                  const s = SM[o.status] ?? [o.status, 'rgba(181,181,181,.15)', '#b5b5b5'];
                  return (
                    <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '6px 0', borderBottom: '1px solid var(--ln)' }}>
                      <div>
                        <p className="mp-mono" style={{ fontWeight: 700, color: 'var(--blue)' }}>{o.order_number}</p>
                        <p style={{ fontSize: 11, color: 'var(--mu)' }}>{tgl(o.created_at)}</p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span className="mp-badge" style={{ background: s[1], color: s[2] }}>{s[0]}</span>
                        <p style={{ fontWeight: 700, marginTop: 4 }}>{rupiah(o.total_amount)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="mp-toast">
          <span>{toast.msg}</span>
          {toast.undo && <button className="mp-btn" style={{ padding: '4px 10px' }} onClick={() => { const f = toast.undo; setToast(null); f?.(); }}>Urungkan</button>}
        </div>
      )}
    </div>
  );
}

function FormModal({ form, cats, brands, busy, onClose, onSave }: any) {
  const it = form.item;
  const [f, setF] = useState<any>(() => {
    if (form.kind === 'barang') {
      return it
        ? { name: it.name ?? '', sku: it.sku ?? '', price: String(it.price ?? ''), weight: String(it.weight ?? ''), category_id: it.category_id ?? it.categories?.id ?? '', brand_id: it.brand_id ?? it.brands?.id ?? '', is_active: !!it.is_active }
        : { name: '', sku: '', price: '', weight: '', category_id: '', brand_id: '', is_active: true };
    }
    if (form.kind === 'ekspedisi') {
      return it
        ? { name: it.name ?? '', type: it.type ?? 'reguler', price_per_kg: String(it.price_per_kg ?? 10000), rates: Array.isArray(it.rates) ? it.rates.map((r: any) => ({ province: r.province ?? '', price_per_kg: Number(r.price_per_kg ?? 0), eta_days: Number(r.eta_days ?? 0) })) : [] }
        : { name: '', type: 'reguler', price_per_kg: '10000', rates: [] };
    }
    return it ? { name: it.name ?? '', description: it.description ?? '' } : { name: '', description: '' };
  });

  const submit = () => {
    if (!String(f.name).trim()) return;
    if (form.kind === 'barang') {
      if (!String(f.sku).trim() || Number(f.price) <= 0) return;
      onSave(form.kind, it?.id ?? null, { name: f.name.trim(), sku: f.sku.trim(), price: Number(f.price), weight: Number(f.weight) || 0, category_id: f.category_id || null, brand_id: f.brand_id || null, is_active: !!f.is_active });
    } else if (form.kind === 'ekspedisi') {
      onSave(form.kind, it?.id ?? null, {
        name: f.name.trim(), type: f.type || 'reguler', price_per_kg: Number(f.price_per_kg) || 10000,
        rates: (f.rates ?? []).filter((r: any) => String(r.province).trim()).map((r: any) => ({ province: r.province.trim(), price_per_kg: Number(r.price_per_kg) || 0, eta_days: Number(r.eta_days) || 0 })),
      });
    } else {
      onSave(form.kind, it?.id ?? null, { name: f.name.trim(), description: String(f.description).trim() || null });
    }
  };

  return (
    <div className="mp-modal">
      <div className="mp-mask" onClick={onClose} />
      <div className={`mp-card ${form.kind !== 'kategori' ? 'wide' : ''}`}>
        <div className="mp-chead">
          <span>{it ? 'Edit' : 'Tambah'} {TITLES[form.kind]}</span>
          <button className="mp-ib" onClick={onClose} aria-label="Tutup"><X size={15} /></button>
        </div>
        <div className="mp-cbody">
          <div><span className="mp-lbl">Nama</span><input className="mp-in" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></div>

          {form.kind === 'kategori' && (
            <div><span className="mp-lbl">Deskripsi (opsional)</span><textarea className="mp-in" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          )}

          {form.kind === 'barang' && (
            <>
              <div className="mp-grid2">
                <div><span className="mp-lbl">Kode SKU</span><input className="mp-in mp-mono" value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })} /></div>
                <div><span className="mp-lbl">Harga jual (Rp)</span><input className="mp-in" type="number" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
                <div><span className="mp-lbl">Berat (gram)</span><input className="mp-in" type="number" value={f.weight} onChange={(e) => setF({ ...f, weight: e.target.value })} /></div>
                <div><span className="mp-lbl">Kategori</span>
                  <select className="mp-in" value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}>
                    <option value="">— pilih —</option>
                    {cats.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div><span className="mp-lbl">Merk</span>
                  <select className="mp-in" value={f.brand_id} onChange={(e) => setF({ ...f, brand_id: e.target.value })}>
                    <option value="">— pilih —</option>
                    {brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: 'var(--mu)' }}>
                <input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} />
                Aktif dijual di katalog customer
              </label>
            </>
          )}

          {form.kind === 'ekspedisi' && (
            <>
              <div className="mp-grid2">
                <div><span className="mp-lbl">Tipe</span><input className="mp-in" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} /></div>
                <div><span className="mp-lbl">Tarif dasar (Rp/kg)</span><input className="mp-in" type="number" value={f.price_per_kg} onChange={(e) => setF({ ...f, price_per_kg: e.target.value })} /></div>
              </div>
              <div className="mp-sec">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="mp-sect" style={{ margin: 0 }}>TARIF PER WILAYAH</span>
                  <button className="mp-btn" onClick={() => setF({ ...f, rates: [...(f.rates ?? []), { province: '', price_per_kg: 0, eta_days: 0 }] })}>+ Wilayah</button>
                </div>
                {(f.rates ?? []).length === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--mu)', textAlign: 'center', padding: 10 }}>Belum ada wilayah — checkout pakai tarif dasar.</p>
                ) : (f.rates ?? []).map((r: any, i: number) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 110px 80px auto', gap: 8, marginBottom: 8 }}>
                    <input className="mp-in" placeholder="Provinsi" value={r.province} onChange={(e) => setF({ ...f, rates: f.rates.map((x: any, idx: number) => idx === i ? { ...x, province: e.target.value } : x) })} />
                    <input className="mp-in" type="number" placeholder="Rp/kg" value={r.price_per_kg} onChange={(e) => setF({ ...f, rates: f.rates.map((x: any, idx: number) => idx === i ? { ...x, price_per_kg: Number(e.target.value) || 0 } : x) })} />
                    <input className="mp-in" type="number" placeholder="ETA" value={r.eta_days} onChange={(e) => setF({ ...f, rates: f.rates.map((x: any, idx: number) => idx === i ? { ...x, eta_days: Number(e.target.value) || 0 } : x) })} />
                    <button className="mp-ib" style={{ color: 'var(--red)' }} onClick={() => setF({ ...f, rates: f.rates.filter((_: any, idx: number) => idx !== i) })} aria-label="Hapus wilayah"><X size={14} /></button>
                  </div>
                ))}
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button className="mp-btn" onClick={onClose}>Batal</button>
            <button className="mp-btn primary" disabled={busy || !String(f.name).trim()} onClick={submit}>Simpan</button>
          </div>
        </div>
      </div>
    </div>
  );
}