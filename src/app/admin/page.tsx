'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Tags, Package, Truck, Users, ClipboardList, Undo2, Plus, RefreshCw, Pencil, Power,
  Search, Eye, X, LogOut, Store, ShieldAlert, MapPin, Landmark, Ban, History, Lock, Printer,
  Map as MapIcon, CreditCard, LayoutDashboard, UserCheck, ClipboardList as ClipboardIcon,
  ZoomIn, Settings, UserPlus, KeyRound, MessageCircle,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { apiFetch, API_BASE } from '@/lib/api';
import AdminLogin from '@/components/AdminLogin';
import { ExportOrdersButton } from '@/components/admin/ExportOrdersButton';

const ROWS = 20;
const rupiah = (n: number) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const tgl = (iso: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
const arr = (res: any, key: string) => (Array.isArray(res) ? res : Array.isArray(res?.[key]) ? res[key] : []);
const addrLine = (a: any) => a ? [a.address, a.city, a.province, a.postal_code].filter(Boolean).join(', ') : '';
const isFinalStatus = (s: string) => s === 'cancelled' || s === 'delivered';
const canPrintLabel = (s: string) => s === 'paid';
const absUrl = (u?: string | null) => (!u ? '' : u.startsWith('http') ? u : `${API_BASE}${u}`);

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
  { id: 'admin', no: 7, label: 'Manajemen Admin', icon: ShieldAlert },
];
const TITLES: Record<string, string> = Object.fromEntries(MENU.map((m) => [m.id, m.label]));
const HEADS: Record<string, string[]> = {
  kategori: ['No', 'Actions', 'Nama Kategori', 'Deskripsi', 'Jml Produk'],
  barang: ['No', 'Actions', 'Kode SKU', 'Nama Barang', 'Kategori', 'Merk', 'Harga', 'Berat', 'Status'],
  ekspedisi: ['No', 'Actions', 'Nama Kurir', 'Catatan'],
  customer: ['No', 'Actions', 'Nama', 'HP', 'Alamat', 'Email', 'Tgl Daftar', 'Order', 'Total Belanja'],
  order: ['No', 'Actions', 'No Order', 'Customer', 'Tanggal', 'Total', 'Status'],
  retur: ['No', 'Actions', 'No Order', 'Customer', 'Item Retur', 'Alasan', 'Rekening Refund', 'Status', 'Nominal Refund'],
  admin: ['No', 'Actions', 'Nama', 'Email', 'HP', 'Status', 'Dibuat'],
};

const cancelDisabled = (s: string) => s !== 'pending' && s !== 'paid';
const cancelTitle = (s: string) =>
  s === 'pending' ? 'Batalkan order (belum dibayar)' :
  s === 'paid' ? 'Batalkan order (belum dikirim)' :
  s === 'shipped' ? 'Tidak bisa dibatalkan — order sudah dikirim' :
  s === 'delivered' ? 'Tidak bisa dibatalkan — order selesai' :
  'Tidak bisa dibatalkan — order sudah dibatalkan';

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
.mp-in:disabled{opacity:.5;cursor:not-allowed}
.mp-search{position:relative;flex:1;max-width:320px}
.mp-search svg.mp-search-icon{position:absolute;left:9px;top:50%;transform:translateY(-50%);color:#9ca3af;pointer-events:none}
.mp-search .mp-in{padding-left:30px}
.mp-search .mp-clear{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:0;cursor:pointer;color:#9ca3af;display:flex;align-items:center;padding:2px;border-radius:4px}
.mp-search .mp-clear:hover{color:var(--red);background:rgba(248,81,73,.12)}
.mp-tbl{width:100%;border-collapse:collapse;border:1px solid var(--ln)}
.mp-tbl th{background:var(--p2);color:#fff;text-align:left;font-size:12.5px;font-weight:700;padding:9px 10px;border:1px solid var(--ln)}
.mp-tbl td{padding:8px 10px;border:1px solid var(--ln);font-size:13px}
.mp-tbl tbody tr:nth-child(odd){background:var(--p2)}
.mp-tbl tbody tr:nth-child(even){background:var(--p3)}
.mp-tbl tbody tr:hover{background:#4b4b4b}
.mp-edit{display:inline-flex;align-items:center;justify-content:center;background:var(--blue);color:#fff;border:0;border-radius:6px;padding:6px 24px;cursor:pointer}
.mp-edit:hover{filter:brightness(1.12)}
.mp-del{display:inline-flex;align-items:center;gap:6px;background:var(--red);color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:12px;font-weight:700}
.mp-del:hover:not(:disabled){filter:brightness(1.12)}
.mp-del:disabled{opacity:.35;cursor:not-allowed;filter:grayscale(1)}
.mp-prn{display:inline-flex;align-items:center;gap:6px;background:var(--green);color:#0a0e13;border:0;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:12px;font-weight:700}
.mp-prn:hover:not(:disabled){filter:brightness(1.12)}
.mp-prn:disabled{opacity:.35;cursor:not-allowed;filter:grayscale(1)}
.mp-tog{display:inline-flex;align-items:center;justify-content:center;width:30px;height:28px;border-radius:6px;border:1px solid var(--ln);background:var(--p2);cursor:pointer;color:var(--mu)}
.mp-tog.on{color:var(--green);border-color:var(--green)}
.mp-tog:disabled{opacity:.35;cursor:not-allowed}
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
.mp-photo-thumb{position:relative;overflow:hidden;border-radius:8px;cursor:pointer}
.mp-photo-thumb img{display:block;width:120px;height:120px;object-fit:cover;transition:transform .25s}
.mp-photo-thumb:hover img{transform:scale(1.05)}
.mp-photo-thumb .mp-photo-overlay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0);transition:background .2s}
.mp-photo-thumb:hover .mp-photo-overlay{background:rgba(0,0,0,.55)}
.mp-photo-thumb .mp-photo-overlay svg{opacity:0;transform:scale(.7);transition:opacity .2s,transform .2s}
.mp-photo-thumb:hover .mp-photo-overlay svg{opacity:1;transform:scale(1)}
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
  const [admins, setAdmins] = useState<any[]>([]);
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [orderRates, setOrderRates] = useState<any[]>([]);
  const [payConf, setPayConf] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [form, setForm] = useState<{ kind: string; item: any } | null>(null);
  const [adminForm, setAdminForm] = useState<any>(null);
  const [pwdTarget, setPwdTarget] = useState<any>(null);
  const [pwdForm, setPwdForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [detail, setDetail] = useState<{ kind: 'order' | 'customer' | 'retur' | 'cancel'; item: any } | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [ship, setShip] = useState('');
  const [resi, setResi] = useState('');
  const [selectedCourierId, setSelectedCourierId] = useState('');
  const [refund, setRefund] = useState('');
  const [retNote, setRetNote] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  const say = (msg: string, undo?: () => void) => {
    setToast({ msg, undo });
    setTimeout(() => setToast((t) => (t && t.msg === msg ? null : t)), 4200);
  };
  const token = typeof window !== 'undefined' ? getToken() : null;
  const H: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const openCancel = (o: any) => {
    if (cancelDisabled(o.status)) return;
    setDetail({ kind: 'cancel', item: o });
    setCancelReason('');
  };
  const openLabel = (o: any) => window.open(`/admin/print-label/${o.id}`, '_blank');

  const labelTitle = (s: string) => {
    if (s === 'paid') return 'Cetak label pengiriman';
    if (s === 'pending') return 'Label belum bisa dicetak — order belum dibayar';
    if (s === 'shipped' || s === 'delivered') return 'Label sudah dicetak saat status DIBAYAR';
    return 'Order dibatalkan — tidak ada label';
  };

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
      apiFetch<any>('/api/admin/staff', { headers: H }).catch(() => ({ admins: [] })),
    ]).then(([c, b, k, p, u, o, rt, st]) => {
      const cs = arr(u, 'users');
      const byId = new Map(cs.map((x: any) => [x.id, x]));
      setCats(arr(c, 'categories'));
      setBrands(arr(b, 'brands'));
      setCouriers(arr(k, 'couriers'));
      setProducts(arr(p, 'products'));
      setCustomers(cs);
      setOrders(arr(o, 'orders').map((ord: any) => ({ ...ord, users: ord.users ?? byId.get(ord.user_id) ?? null })));
      setReturns(arr(rt, 'returns'));
      setAdmins(arr(st, 'admins'));
    }).catch((e) => setError(e.message)).finally(() => setLoadingData(false));
  };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);
  useEffect(() => { setPage(1); }, [q, view, from, to, statusFilter]);

  const orderAddress = useMemo(() => {
    if (detail?.kind !== 'order') return null;
    if (detail.item.addresses) return detail.item.addresses;
    const aid = detail.item.address_id;
    if (!aid) return null;
    for (const c of customers) {
      const found = (c.addresses ?? []).find((a: any) => a.id === aid);
      if (found) return found;
    }
    return null;
  }, [detail, customers]);

  const customerChoseCourier = useMemo(() => {
    if (detail?.kind !== 'order') return false;
    return orderHistory.some((h: any) =>
      String(h.notes ?? '').toLowerCase().includes('kurir pilihan')
    );
  }, [detail, orderHistory]);

  useEffect(() => {
    if (detail?.kind === 'order' && token) {
      apiFetch<any>(`/api/admin/orders/${detail.item.id}/history`, { headers: H })
        .then((r) => setOrderHistory(arr(r, 'history')))
        .catch(() => setOrderHistory([]));
      setSelectedCourierId(detail.item.couriers?.id ?? '');
      setResi(detail.item.tracking_number ?? '');
      apiFetch<any>(`/api/admin/orders/${detail.item.id}/payment-confirmation`, { headers: H })
        .then((r) => setPayConf(r.confirmation ?? null))
        .catch(() => setPayConf(null));
    } else {
      setOrderHistory([]);
      setOrderRates([]);
      setSelectedCourierId('');
      setResi('');
      setPayConf(null);
    }
  }, [detail, token]);

  useEffect(() => {
    if (detail?.kind === 'order' && orderAddress) {
      const qs = orderAddress.city_id
        ? `city_id=${orderAddress.city_id}`
        : `province=${encodeURIComponent(orderAddress.province ?? '')}&city=${encodeURIComponent(orderAddress.city ?? '')}`;
      apiFetch<any>(`/api/regions/coverage?${qs}`)
        .then((r) => setOrderRates(r.rates ?? []))
        .catch(() => setOrderRates([]));
    } else {
      setOrderRates([]);
    }
  }, [detail, orderAddress]);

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

  const toggleAdmin = async (a: any) => {
    if (a.id === user?.id) { say('Tidak bisa menonaktifkan akun sendiri.'); return; }
    const next = !a.is_active;
    setAdmins((s) => s.map((x) => (x.id === a.id ? { ...x, is_active: next } : x)));
    const ok = await call('PUT', `/api/admin/staff/${a.id}/toggle-active`, {}, next ? `${a.full_name} diaktifkan` : `${a.full_name} dinonaktifkan`);
    if (!ok) setAdmins((s) => s.map((x) => (x.id === a.id ? { ...x, is_active: a.is_active } : x)));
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

  const shipOrder = async (o: any) => {
    if (!resi.trim()) { say('Isi nomor resi terlebih dahulu.'); return; }
    const ok = await call('PUT', `/api/admin/orders/${o.id}/ship`, { tracking_number: resi.trim() }, `Order dikirim dengan resi ${resi.trim()}`);
    if (ok) {
      setDetail((d) => (d && d.item.id === o.id ? { ...d, item: { ...d.item, status: 'shipped', tracking_number: resi.trim() } } : d));
      apiFetch<any>(`/api/admin/orders/${o.id}/history`, { headers: H }).then((r) => setOrderHistory(arr(r, 'history'))).catch(() => {});
    }
  };

  const saveResi = async (o: any) => {
    if (!resi.trim()) return;
    const ok = await call('PUT', `/api/admin/orders/${o.id}/tracking`, { tracking_number: resi.trim() }, `Resi disimpan: ${resi.trim()}`);
    if (ok) setDetail((d) => (d && d.item.id === o.id ? { ...d, item: { ...d.item, tracking_number: resi.trim() } } : d));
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

  const applyCourier = async () => {
    if (!detail || detail.kind !== 'order') return;
    const ok = await call('PUT', `/api/admin/orders/${detail.item.id}/courier`, { courier_id: selectedCourierId || null }, 'Kurir diperbarui');
    if (ok) {
      const updated = orders.find((o) => o.id === detail.item.id);
      if (updated) setDetail({ kind: 'order', item: updated });
    }
  };

  const createAdmin = async () => {
    if (!adminForm.full_name.trim() || !adminForm.email.trim() || !adminForm.phone.trim() || !adminForm.password) {
      say('Nama, email, HP, dan password wajib diisi'); return;
    }
    if (adminForm.password.length < 6) { say('Password minimal 6 karakter'); return; }
    const ok = await call('POST', '/api/admin/staff', adminForm, `Admin ${adminForm.full_name} dibuat`);
    if (ok) { setAdminForm(null); }
  };

  const changeAdminPassword = async () => {
    if (!pwdForm.current_password || !pwdForm.new_password || !pwdForm.confirm) {
      say('Semua field password wajib diisi'); return;
    }
    if (pwdForm.new_password.length < 6) { say('Password baru minimal 6 karakter'); return; }
    if (pwdForm.new_password !== pwdForm.confirm) { say('Konfirmasi password tidak cocok'); return; }
    const ok = await call('PUT', `/api/admin/staff/${pwdTarget.id}/password`, {
      current_password: pwdForm.current_password,
      new_password: pwdForm.new_password,
    }, `Password ${pwdTarget.full_name} diganti`);
    if (ok) { setPwdTarget(null); setPwdForm({ current_password: '', new_password: '', confirm: '' }); }
  };

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const has = (...vals: any[]) => !s || vals.some((v) => String(v ?? '').toLowerCase().includes(s));
    let list: any[] = [];
    if (view === 'kategori') list = cats.filter((c) => has(c.name, c.description));
    if (view === 'barang') list = products.filter((p) => !p.deleted_at && has(p.name, p.sku, p.categories?.name, p.brands?.name));
    if (view === 'ekspedisi') list = couriers.filter((k) => has(k.name));
    if (view === 'customer') list = customers.filter((c) => has(c.full_name, c.phone, c.email, addrLine(c.primary_address ?? (c.addresses ?? [])[0])));
    if (view === 'retur') list = returns.filter((x) => has(x.orders?.order_number, x.users_returns_user_idTousers?.full_name, x.reason, x.bank_name, x.bank_account));
    if (view === 'admin') list = admins.filter((a) => has(a.full_name, a.email, a.phone));
    if (view === 'order') {
      list = orders.filter((o) => has(o.order_number, o.users?.full_name, o.users?.phone));
      if (statusFilter) list = list.filter((o) => o.status === statusFilter);
      if (from) list = list.filter((o) => new Date(o.created_at) >= new Date(`${from}T00:00:00`));
      if (to) list = list.filter((o) => new Date(o.created_at) <= new Date(`${to}T23:59:59`));
      list = [...list].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    }
    return list;
  }, [view, q, cats, couriers, products, customers, orders, returns, admins, from, to, statusFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / ROWS));
  const safePage = Math.min(page, pages);
  const rows = filtered.slice((safePage - 1) * ROWS, safePage * ROWS);
  const no = (i: number) => (safePage - 1) * ROWS + i + 1;

  const selectedRate = orderRates.find((r) => r.courier?.id === selectedCourierId) ?? null;

  const orderStatus = detail?.kind === 'order' ? detail.item.status : '';
  const courierLocked =
    ['shipped', 'delivered', 'cancelled'].includes(orderStatus) ||
    (orderStatus === 'paid' && !!detail?.item?.courier_id);
  const shipLocked = courierLocked;

  const orderKg = useMemo(() => {
    if (detail?.kind !== 'order') return 1;
    const items = detail.item.order_items ?? [];
    let g = 0;
    for (const it of items) {
      const p = products.find((x) => x.id === it.product_id);
      g += Number(p?.weight ?? 0) * Number(it.quantity ?? 1);
    }
    return Math.max(1, Math.ceil(g / 1000));
  }, [detail, products]);

  const previewOngkir = selectedRate ? orderKg * Number(selectedRate.price_per_kg) : null;

  useEffect(() => {
    if (previewOngkir != null && !courierLocked) setShip(String(previewOngkir));
  }, [previewOngkir, courierLocked]);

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

  const renderReturnItemsSummary = (ret: any) => {
    const items = Array.isArray(ret?.return_items) ? ret.return_items : [];
    if (items.length === 0) return <span style={{ fontSize: 11, color: 'var(--mu)' }}>—</span>;
    if (items.length === 1) {
      return (
        <span style={{ fontSize: 12 }}>
          <strong>{items[0].product_name}</strong>
          <span style={{ color: 'var(--mu)', marginLeft: 4 }}>({items[0].quantity}×)</span>
        </span>
      );
    }
    return (
      <span style={{ fontSize: 12 }}>
        <strong>{items.length} item</strong>
        <span style={{ color: 'var(--mu)', marginLeft: 4 }}>({items.map((i: any) => i.product_name).join(', ').slice(0, 40)}{items.map((i: any) => i.product_name).join(', ').length > 40 ? '…' : ''})</span>
      </span>
    );
  };

  const getEvidencePhotos = (ret: any): string[] => {
    if (Array.isArray(ret?.evidence_urls) && ret.evidence_urls.length > 0) {
      return ret.evidence_urls.filter(Boolean).map(String);
    }
    if (ret?.evidence_url) return [String(ret.evidence_url)];
    return [];
  };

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
        <td>
          <div style={{ maxWidth: 220 }}>
            <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
            {p.description && <div style={{ fontSize: 11, color: 'var(--mu)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>{p.description}</div>}
          </div>
        </td>
        <td style={{ color: 'var(--mu)' }}>{p.categories?.name ?? '—'}</td>
        <td style={{ color: 'var(--mu)' }}>{p.brands?.name ?? '—'}</td>
        <td style={{ fontWeight: 700 }}>{rupiah(p.price)}</td>
        <td>{p.weight}g</td>
        <td><span className="mp-badge" style={p.is_active ? { background: 'rgba(63,185,80,.2)', color: '#3fb950' } : { background: 'rgba(181,181,181,.15)', color: 'var(--mu)' }}>{p.is_active ? 'AKTIF' : 'NONAKTIF'}</span></td>
      </tr>
    ));
    if (view === 'ekspedisi') return rows.map((k, i) => (
      <tr key={k.id}>
        <td style={{ width: 40 }}>{no(i)}</td>
        <td style={{ width: 110 }}>{editBtn(() => setForm({ kind: 'ekspedisi', item: k }))}</td>
        <td style={{ fontWeight: 600 }}>{k.name}</td>
        <td style={{ color: 'var(--mu)', fontSize: 12 }}>Tarif per kota diatur di Master Wilayah</td>
      </tr>
    ));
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
      const openRetur = () => { setDetail({ kind: 'retur', item: x }); setRefund(String(x.refund_amount ?? 0)); setRetNote(x.notes ?? ''); };
      return (
        <tr key={x.id}>
          <td style={{ width: 40 }}>{no(i)}</td>
          <td style={{ width: 110 }}>{eyeBtn(openRetur)}</td>
          <td className="mp-mono" style={{ fontWeight: 700, color: 'var(--blue)' }}>{x.orders?.order_number ?? '—'}</td>
          <td>{x.users_returns_user_idTousers?.full_name ?? '—'}</td>
          <td style={{ maxWidth: 260 }}>{renderReturnItemsSummary(x)}</td>
          <td style={{ maxWidth: 220, color: 'var(--mu)' }}><span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={x.reason}>{x.reason}</span></td>
          <td className="mp-mono" style={{ fontSize: 12 }}>{x.bank_name} · {x.bank_account}</td>
          <td><span className="mp-badge" style={{ background: m[1], color: m[2] }}>{m[0]}</span></td>
          <td style={{ fontWeight: 700 }}>{Number(x.refund_amount) > 0 ? rupiah(x.refund_amount) : '—'}</td>
        </tr>
      );
    });
    if (view === 'admin') return rows.map((a, i) => {
      const isMe = a.id === user?.id;
      return (
        <tr key={a.id}>
          <td style={{ width: 40 }}>{no(i)}</td>
          <td style={{ width: 160 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`mp-tog ${a.is_active ? 'on' : ''}`}
                title={isMe ? 'Akun anda sendiri' : a.is_active ? 'Klik untuk nonaktifkan' : 'Klik untuk aktifkan'}
                onClick={() => toggleAdmin(a)}
                disabled={isMe}
                aria-label="Toggle aktif"
              >
                <Power size={14} />
              </button>
              <button
                className="mp-edit"
                title="Ganti password"
                onClick={() => { setPwdTarget(a); setPwdForm({ current_password: '', new_password: '', confirm: '' }); }}
                aria-label="Ganti password"
              >
                <KeyRound size={14} />
              </button>
            </div>
          </td>
          <td>
            <div>
              <span style={{ fontWeight: 600 }}>{a.full_name}</span>
              {isMe && <span className="mp-chip2" style={{ marginLeft: 6 }}>ANDA</span>}
            </div>
          </td>
          <td className="mp-mono" style={{ fontSize: 12 }}>{a.email}</td>
          <td className="mp-mono" style={{ fontSize: 12 }}>{a.phone}</td>
          <td>
            <span className="mp-badge" style={a.is_active ? { background: 'rgba(63,185,80,.2)', color: '#3fb950' } : { background: 'rgba(248,81,73,.2)', color: '#f85149' }}>
              {a.is_active ? 'AKTIF' : 'NONAKTIF'}
            </span>
          </td>
          <td style={{ color: 'var(--mu)', fontSize: 12 }}>{tgl(a.created_at)}</td>
        </tr>
      );
    });
    return rows.map((o, i) => {
      const s = SM[o.status] ?? [o.status, 'rgba(181,181,181,.15)', '#b5b5b5'];
      return (
        <tr key={o.id}>
          <td style={{ width: 40 }}>{no(i)}</td>
          <td style={{ width: 210 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {eyeBtn(() => { setDetail({ kind: 'order', item: o }); setShip(String(o.shipping_cost ?? 0)); setResi(o.tracking_number ?? ''); })}
              <button
                className="mp-prn"
                disabled={!canPrintLabel(o.status)}
                title={labelTitle(o.status)}
                aria-label="Cetak label"
                onClick={() => openLabel(o)}
              >
                <Printer size={13} /> Label
              </button>
              <button
                className="mp-del"
                disabled={cancelDisabled(o.status)}
                title={cancelTitle(o.status)}
                aria-label="Batalkan order"
                onClick={() => openCancel(o)}
              >
                <Ban size={13} /> Batal
              </button>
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
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/admin/dashboard" className="mp-ib" title="Dashboard" aria-label="Dashboard"><LayoutDashboard size={15} /></Link>
          <Link href="/admin/chat" className="mp-ib" title="Chat Customer" aria-label="Chat Customer"><MessageCircle size={15} /></Link>
          <Link href="/admin/wilayah" className="mp-ib" title="Master Wilayah & Kurir per Kota" aria-label="Master Wilayah"><MapIcon size={15} /></Link>
          <Link href="/admin/pembayaran" className="mp-ib" title="Metode Pembayaran" aria-label="Metode Pembayaran"><CreditCard size={15} /></Link>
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
          <Link href="/admin/dashboard" className="mp-item" style={{ marginTop: 8, borderTop: '1px solid var(--ln)', paddingTop: 10 }}>
            <span className="mp-no"><LayoutDashboard size={11} /></span>
            <LayoutDashboard size={15} />
            <span>Dashboard</span>
          </Link>
          <Link href="/admin/chat" className="mp-item" style={{ marginTop: 2 }}>
            <span className="mp-no"><MessageCircle size={11} /></span>
            <MessageCircle size={15} />
            <span>Chat Customer</span>
          </Link>
          <Link href="/admin/wilayah" className="mp-item" style={{ marginTop: 2 }}>
            <span className="mp-no"><MapIcon size={11} /></span>
            <MapIcon size={15} />
            <span>Master Wilayah & Kurir</span>
          </Link>
          <Link href="/admin/pembayaran" className="mp-item" style={{ marginTop: 2 }}>
            <span className="mp-no"><CreditCard size={11} /></span>
            <CreditCard size={15} />
            <span>Metode Pembayaran</span>
          </Link>
          <Link href="/admin/settings" className="mp-item" style={{ marginTop: 2 }}>
            <span className="mp-no"><Settings size={11} /></span>
            <Settings size={15} />
            <span>Pengaturan Toko</span>
          </Link>
        </aside>

        <main className="mp-main">
          <h1 className="mp-title">{TITLES[view]}</h1>

          <div className="mp-bar">
            {view !== 'order' && view !== 'customer' && view !== 'retur' && view !== 'admin' && (
              <button className="mp-ib add" title="Tambah data" onClick={() => setForm({ kind: view, item: null })} aria-label="Tambah data"><Plus size={16} /></button>
            )}
            {view === 'admin' && (
              <button className="mp-ib add" title="Tambah admin baru" onClick={() => setAdminForm({ full_name: '', email: '', phone: '', password: '' })} aria-label="Tambah admin">
                <UserPlus size={16} />
              </button>
            )}
            <button className="mp-ib ref" title="Refresh" onClick={load} aria-label="Refresh"><RefreshCw size={15} /></button>
            <div className="mp-search">
              <Search size={14} className="mp-search-icon" />
              <input className="mp-in" style={q ? { paddingRight: 30 } : undefined} placeholder="Cari…" value={q} onChange={(e) => setQ(e.target.value)} />
              {q && (
                <button className="mp-clear" onClick={() => setQ('')} title="Reset filter" aria-label="Reset filter">
                  <X size={14} />
                </button>
              )}
            </div>
            {view === 'order' && (
              <>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button className={`mp-pg ${statusFilter === '' ? 'on' : ''}`} style={{ padding: '0 10px' }} onClick={() => setStatusFilter('')}>Semua</button>
                  {Object.entries(SM).map(([k, v]) => (
                    <button key={k} className={`mp-pg ${statusFilter === k ? 'on' : ''}`} style={{ padding: '0 10px', color: statusFilter === k ? '#fff' : v[2] }} onClick={() => setStatusFilter(k)}>
                      {v[0]}
                    </button>
                  ))}
                </div>
                <input className="mp-in" style={{ width: 150 }} type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Dari tanggal" />
                <input className="mp-in" style={{ width: 150 }} type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Sampai tanggal" />
                <span style={{ marginLeft: 'auto' }}>
                  <ExportOrdersButton orders={filtered} />
                </span>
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

      {adminForm && (
        <div className="mp-modal">
          <div className="mp-mask" onClick={() => setAdminForm(null)} />
          <div className="mp-card">
            <div className="mp-chead">
              <span>Tambah Admin Baru</span>
              <button className="mp-ib" onClick={() => setAdminForm(null)} aria-label="Tutup"><X size={15} /></button>
            </div>
            <div className="mp-cbody">
              <div>
                <span className="mp-lbl">Nama Lengkap</span>
                <input className="mp-in" value={adminForm.full_name} onChange={(e) => setAdminForm({ ...adminForm, full_name: e.target.value })} autoFocus />
              </div>
              <div>
                <span className="mp-lbl">Email</span>
                <input className="mp-in" type="email" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} />
              </div>
              <div>
                <span className="mp-lbl">Nomor HP</span>
                <input className="mp-in" value={adminForm.phone} onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })} />
              </div>
              <div>
                <span className="mp-lbl">Password (minimal 6 karakter)</span>
                <input className="mp-in" type="password" value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button className="mp-btn" onClick={() => setAdminForm(null)}>Batal</button>
                <button className="mp-btn primary" disabled={busy} onClick={createAdmin}>Simpan</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {pwdTarget && (
        <div className="mp-modal">
          <div className="mp-mask" onClick={() => setPwdTarget(null)} />
          <div className="mp-card">
            <div className="mp-chead">
              <span>Ganti Password — {pwdTarget.full_name}</span>
              <button className="mp-ib" onClick={() => setPwdTarget(null)} aria-label="Tutup"><X size={15} /></button>
            </div>
            <div className="mp-cbody">
              <div className="mp-sec" style={{ borderColor: 'var(--amber)' }}>
                <p className="mp-sect" style={{ color: 'var(--amber)' }}>⚠ VERIFIKASI IDENTITAS</p>
                <p style={{ fontSize: 12, color: 'var(--mu)' }}>
                  Masukkan password <strong>AKUN ANDA SENDIRI</strong> untuk verifikasi, lalu password baru untuk <strong>{pwdTarget.full_name}</strong>.
                </p>
              </div>
              <div>
                <span className="mp-lbl">Password Anda (verifikasi)</span>
                <input className="mp-in" type="password" value={pwdForm.current_password} onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })} autoFocus />
              </div>
              <div>
                <span className="mp-lbl">Password baru untuk {pwdTarget.full_name}</span>
                <input className="mp-in" type="password" value={pwdForm.new_password} onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })} />
              </div>
              <div>
                <span className="mp-lbl">Konfirmasi password baru</span>
                <input className="mp-in" type="password" value={pwdForm.confirm} onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button className="mp-btn" onClick={() => setPwdTarget(null)}>Batal</button>
                <button className="mp-btn primary" disabled={busy} onClick={changeAdminPassword}>Ganti Password</button>
              </div>
            </div>
          </div>
        </div>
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
              <button className="mp-ib" onClick={() => setDetail(null)} aria-label="Tutup"><X size={15} /></button>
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

              {payConf && (
                <div className="mp-sec" style={{ borderColor: 'var(--amber)' }}>
                  <p className="mp-sect" style={{ color: 'var(--amber)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CreditCard size={12} /> CUSTOMER KONFIRMASI BAYAR
                  </p>
                  <p style={{ fontSize: 12 }}>
                    {payConf.users?.full_name ?? 'Customer'} melaporkan pembayaran pada <strong>{tgl(payConf.confirmed_at)}</strong>.
                  </p>
                  {payConf.note && <p style={{ fontSize: 12, color: 'var(--mu)', marginTop: 4 }}>📝 {payConf.note}</p>}
                  <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 6 }}>Verifikasi mutasi bank/e-wallet Anda, lalu tekan → DIBAYAR bila cocok.</p>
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

                  {detail.item.status === 'paid' && (
                    <>
                      <div style={{ marginBottom: 10 }}>
                        <span className="mp-lbl">NOMOR RESI (dari kurir, wajib untuk mengirim)</span>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            className="mp-in mp-mono"
                            placeholder="mis. JNE1234567890 / SICEPAT123456"
                            value={resi}
                            onChange={(e) => setResi(e.target.value)}
                            autoFocus
                          />
                        </div>
                        <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 4 }}>
                          Serahkan paket ke kurir → dapatkan nomor resi → isi di sini → baru tekan → DIKIRIM.
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          className="mp-btn"
                          disabled={busy || !resi.trim()}
                          title={!resi.trim() ? 'Isi nomor resi dulu' : 'Kirim order + simpan resi'}
                          style={{ background: 'var(--blue)', borderColor: 'var(--blue)', color: '#fff' }}
                          onClick={() => shipOrder(detail.item)}
                        >
                          → DIKIRIM
                        </button>
                      </div>
                    </>
                  )}

                  {detail.item.status === 'shipped' && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        className="mp-btn"
                        disabled={busy}
                        style={{ background: 'var(--blue)', borderColor: 'var(--blue)', color: '#fff' }}
                        onClick={() => changeStatus(detail.item, 'delivered')}
                      >
                        → SELESAI
                      </button>
                    </div>
                  )}

                  {detail.item.status === 'pending' && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        className="mp-btn"
                        disabled={busy}
                        style={{ background: 'var(--blue)', borderColor: 'var(--blue)', color: '#fff' }}
                        onClick={() => changeStatus(detail.item, 'paid')}
                      >
                        → DIBAYAR
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!isFinalStatus(detail.item.status) && (
                <div className="mp-sec">
                  <p className="mp-sect" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Truck size={12} /> KURIR PENGIRIMAN (SESUAI KOTA CUSTOMER)
                  </p>

                  {detail.item.couriers?.id && (
                    <div style={{ marginBottom: 8, padding: '8px 10px', borderRadius: 6, background: customerChoseCourier ? 'rgba(63,185,80,.12)' : 'rgba(181,181,181,.12)', border: `1px solid ${customerChoseCourier ? 'var(--green)' : 'var(--ln)'}`, fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <UserCheck size={14} style={{ color: customerChoseCourier ? 'var(--green)' : 'var(--mu)' }} />
                      <span style={{ color: customerChoseCourier ? 'var(--green)' : 'var(--mu)', fontWeight: 700 }}>
                        {customerChoseCourier ? 'DIPILIH CUSTOMER SAAT CHECKOUT' : 'KURIR SAAT INI'}
                      </span>
                      <span style={{ color: 'var(--tx)', fontWeight: 600 }}>{detail.item.couriers.name}</span>
                    </div>
                  )}

                  <p style={{ fontSize: 11, color: 'var(--mu)', marginBottom: 8 }}>
                    {detail.item.couriers?.id
                      ? (customerChoseCourier
                        ? 'Customer memilih kurir ini saat checkout. Anda dapat mengganti sebelum menekan → DIBAYAR. Setelah DIBAYAR, kurir terkunci untuk mencetak label.'
                        : 'Kurir ditetapkan oleh admin. Anda dapat mengganti sebelum menekan → DIBAYAR.')
                      : 'Belum ada kurir. Pilih salah satu sebelum verifikasi pembayaran.'}
                  </p>

                  {orderRates.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--amber)' }}>
                      Belum ada kurir yang melayani kota <strong>{orderAddress?.city ?? '—'}</strong>.
                      <Link href="/admin/wilayah" style={{ color: 'var(--blue)', marginLeft: 6, textDecoration: 'underline' }}>Tetapkan kurir di Master Wilayah →</Link>
                    </div>
                  ) : (
                    <>
                      {courierLocked && (
                        <p style={{ fontSize: 11, color: 'var(--mu)', marginBottom: 6 }}>
                          Kurir terkunci: order sudah DIBAYAR dengan kurir terpilih (label tercetak) atau sudah dikirim.
                        </p>
                      )}
                      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 200 }}>
                          <span className="mp-lbl">Pilih kurir yang melayani kota ini</span>
                          <select className="mp-in" value={selectedCourierId} disabled={courierLocked} onChange={(e) => setSelectedCourierId(e.target.value)}>
                            <option value="">— belum ditentukan —</option>
                            {orderRates.map((rt: any) => (
                              <option key={rt.courier?.id} value={rt.courier?.id}>
                                {rt.courier?.name} · {rupiah(rt.price_per_kg)}/kg · {rt.eta_days} hari
                              </option>
                            ))}
                          </select>
                        </div>
                        <button className="mp-btn primary" disabled={busy || !selectedCourierId || courierLocked} onClick={applyCourier}>Terapkan Kurir</button>
                      </div>
                      {selectedRate && !courierLocked && (
                        <div style={{ marginTop: 8, fontSize: 12, color: 'var(--mu)' }}>
                          <p>Berat order: <strong style={{ color: 'var(--tx)' }}>{orderKg} kg</strong> · tarif {rupiah(selectedRate.price_per_kg)}/kg · estimasi {selectedRate.eta_days} hari</p>
                          <p style={{ marginTop: 4 }}>Ongkir otomatis: <strong style={{ color: 'var(--green)' }}>{rupiah(previewOngkir ?? 0)}</strong> · Total sementara: <strong style={{ color: 'var(--blue)' }}>{rupiah(Number(detail.item.subtotal) + (previewOngkir ?? 0))}</strong></p>
                          <p style={{ marginTop: 4, fontSize: 11 }}>Angka dihitung live saat kurir diganti. Tekan Terapkan Kurir untuk menyimpan ke order.</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {['shipped', 'delivered'].includes(detail.item.status) && (
                <div className="mp-sec" style={{ borderColor: 'var(--violet)' }}>
                  <p className="mp-sect" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ClipboardIcon size={12} /> NOMOR RESI PENGIRIMAN
                  </p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="mp-in mp-mono" placeholder="mis. JNE1234567890" value={resi} onChange={(e) => setResi(e.target.value)} />
                    <button className="mp-btn" disabled={busy || !resi.trim()} onClick={() => saveResi(detail.item)}>Simpan Resi</button>
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 6 }}>
                    {detail.item.tracking_number
                      ? 'Resi tersimpan. Tekan Simpan Resi untuk memperbaiki bila nomor salah.'
                      : 'Order ini dikirim tanpa resi. Isi nomor resi lalu Simpan Resi agar customer bisa melacak.'}
                  </p>
                </div>
              )}

              {!isFinalStatus(detail.item.status) && (
                <div className="mp-sec">
                  <p className="mp-sect">ONGKIR (OVERRIDE BILA REAL BERBEDA)</p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="mp-in" type="number" value={ship} disabled={shipLocked} onChange={(e) => setShip(e.target.value)} />
                    <button className="mp-btn" disabled={busy || shipLocked} onClick={async () => { const ok = await call('PUT', `/api/admin/orders/${detail.item.id}/shipping`, { shipping_cost: Number(ship) || 0 }, 'Ongkir diperbarui'); if (ok) setDetail(null); }}>Simpan</button>
                  </div>
                  {shipLocked && (
                    <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 6 }}>
                      {orderStatus === 'paid'
                        ? 'Ongkir terkunci mengikuti kurir yang sudah ditetapkan saat status DIBAYAR.'
                        : 'Ongkir terkunci karena order sudah dikirim/selesai/batal.'}
                    </p>
                  )}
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
              {orderAddress && (
                <div className="mp-sec">
                  <p className="mp-sect">ALAMAT PENGIRIMAN ORDER</p>
                  <p style={{ fontWeight: 600 }}>{orderAddress.recipient_name} · {orderAddress.phone}</p>
                  <p style={{ fontSize: 12, color: 'var(--mu)', marginTop: 4 }}>{addrLine(orderAddress)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {detail?.kind === 'retur' && (() => {
        const photos = getEvidencePhotos(detail.item);
        return (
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

                {photos.length > 0 ? (
                  <div className="mp-sec">
                    <p className="mp-sect">FOTO BUKTI ({photos.length})</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                      {photos.map((url, idx) => (
                        <div
                          key={idx}
                          className="mp-photo-thumb"
                          onClick={() => setLightboxUrl(url)}
                          title="Klik untuk memperbesar"
                        >
                          <img src={url} alt={`bukti-${idx + 1}`} />
                          <div className="mp-photo-overlay">
                            <ZoomIn size={28} color="#fff" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mp-sec" style={{ borderColor: 'var(--amber)' }}>
                    <p className="mp-sect" style={{ color: 'var(--amber)' }}>ℹ DATA LAMA</p>
                    <p style={{ fontSize: 12, color: 'var(--mu)' }}>
                      Pengajuan ini dibuat sebelum fitur foto bukti & pilih item aktif, sehingga tidak memiliki foto/daftar item.
                    </p>
                  </div>
                )}

                <div className="mp-sec">
                  <p className="mp-sect">CUSTOMER</p>
                  <p style={{ fontWeight: 600 }}>{detail.item.users_returns_user_idTousers?.full_name ?? '—'} · <span className="mp-mono">{detail.item.users_returns_user_idTousers?.phone ?? ''}</span></p>
                </div>
                <div className="mp-sec">
                  <p className="mp-sect">ALASAN RETUR</p>
                  <p style={{ fontSize: 13 }}>{detail.item.reason}</p>
                </div>

                {Array.isArray(detail.item.return_items) && detail.item.return_items.length > 0 && (
                  <div className="mp-sec">
                    <p className="mp-sect">ITEM YANG DIRETUR ({detail.item.return_items.length})</p>
                    {detail.item.return_items.map((ri: any, idx: number) => (
                      <div key={ri.id ?? idx} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '6px 0', borderBottom: idx < detail.item.return_items.length - 1 ? '1px solid var(--ln)' : 'none' }}>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontWeight: 600, fontSize: 13 }}>{ri.product_name}</p>
                          <p className="mp-mono" style={{ fontSize: 11, color: 'var(--mu)' }}>{ri.sku} · {ri.quantity} × {rupiah(ri.unit_price)}</p>
                        </div>
                        <p style={{ fontWeight: 700, fontSize: 13 }}>{rupiah(ri.subtotal)}</p>
                      </div>
                    ))}
                  </div>
                )}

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
                      <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 6 }}>Total item retur: {rupiah(detail.item.refund_amount ?? 0)}. Isi sesuai nominal yang akan ditransfer.</p>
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
        );
      })()}

      {lightboxUrl && (
        <div className="mp-modal" style={{ zIndex: 90 }}>
          <div className="mp-mask" onClick={() => setLightboxUrl(null)} />
          <div style={{ position: 'relative', maxWidth: '92vw', maxHeight: '92vh', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <button
              className="mp-ib"
              onClick={() => setLightboxUrl(null)}
              aria-label="Tutup"
              style={{
                position: 'absolute',
                top: -44,
                right: 0,
                width: 38,
                height: 38,
                background: 'var(--p2)',
                border: '1px solid var(--ln)',
                color: '#fff',
                zIndex: 2,
              }}
              title="Tutup (Esc)"
            >
              <X size={18} />
            </button>
            <img
              src={lightboxUrl}
              alt="bukti besar"
              style={{
                maxWidth: '90vw',
                maxHeight: '88vh',
                objectFit: 'contain',
                borderRadius: 8,
                border: '1px solid var(--ln)',
                background: '#000',
              }}
            />
            <p style={{ marginTop: 10, fontSize: 12, color: 'var(--mu)' }}>
              Klik di luar foto atau tekan tombol ✕ untuk kembali ke form
            </p>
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
        ? { name: it.name ?? '', sku: it.sku ?? '', price: String(it.price ?? ''), weight: String(it.weight ?? ''), category_id: it.category_id ?? it.categories?.id ?? '', brand_id: it.brand_id ?? it.brands?.id ?? '', is_active: !!it.is_active, description: it.description ?? '' }
        : { name: '', sku: '', price: '', weight: '', category_id: '', brand_id: '', is_active: true, description: '' };
    }
    if (form.kind === 'ekspedisi') return it ? { name: it.name ?? '' } : { name: '' };
    return it ? { name: it.name ?? '', description: it.description ?? '' } : { name: '', description: '' };
  });
  const [imgPreview, setImgPreview] = useState<string | null>(it?.image_url ?? null);
  const [imgUploading, setImgUploading] = useState(false);
  const [imgError, setImgError] = useState('');

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setImgError('Hanya JPG, PNG, WEBP yang diperbolehkan');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImgError('Ukuran maks 5MB');
      e.target.value = '';
      return;
    }
    if (!it?.id) {
      setImgError('Simpan produk dulu sebelum upload gambar');
      e.target.value = '';
      return;
    }
    setImgUploading(true);
    setImgError('');
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await fetch(`${API_BASE}/api/admin/products/${it.id}/image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal upload');
      setImgPreview(data.product.image_url);
    } catch (e: any) {
      setImgError(e.message);
    } finally {
      setImgUploading(false);
      e.target.value = '';
    }
  };

  const handleImageDelete = async () => {
    if (!it?.id) return;
    setImgUploading(true);
    setImgError('');
    try {
      const res = await fetch(`${API_BASE}/api/admin/products/${it.id}/image`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Gagal hapus gambar');
      }
      setImgPreview(null);
    } catch (e: any) {
      setImgError(e.message);
    } finally {
      setImgUploading(false);
    }
  };

  const submit = () => {
    if (!String(f.name).trim()) return;
    if (form.kind === 'barang') {
      if (!String(f.sku).trim() || Number(f.price) <= 0) return;
      onSave(form.kind, it?.id ?? null, {
        name: f.name.trim(),
        sku: f.sku.trim(),
        price: Number(f.price),
        weight: Number(f.weight) || 0,
        category_id: f.category_id || null,
        brand_id: f.brand_id || null,
        is_active: !!f.is_active,
        description: String(f.description).trim() || null,
      });
    } else if (form.kind === 'ekspedisi') {
      onSave(form.kind, it?.id ?? null, { name: f.name.trim(), type: 'reguler', price_per_kg: 10000 });
    } else {
      onSave(form.kind, it?.id ?? null, { name: f.name.trim(), description: String(f.description).trim() || null });
    }
  };

  return (
    <div className="mp-modal">
      <div className="mp-mask" onClick={onClose} />
      <div className={`mp-card ${form.kind === 'barang' ? 'wide' : ''}`}>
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

              <div className="mp-sec">
                <p className="mp-sect">GAMBAR PRODUK</p>
                {imgPreview ? (
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <img src={absUrl(imgPreview)} alt="Preview" style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--ln)', background: 'var(--p3)' }} />
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 12, color: 'var(--mu)', marginBottom: 6 }}>Gambar saat ini. Upload baru untuk mengganti, atau hapus.</p>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <label className="mp-btn" style={{ cursor: imgUploading ? 'not-allowed' : 'pointer', opacity: imgUploading ? 0.6 : 1 }}>
                          {imgUploading ? 'Mengunggah…' : '📷 Ganti Gambar'}
                          <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleImageChange} disabled={imgUploading} />
                        </label>
                        <button className="mp-btn" style={{ color: 'var(--red)' }} onClick={handleImageDelete} disabled={imgUploading}>Hapus</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="mp-btn" style={{ cursor: imgUploading ? 'not-allowed' : 'pointer', opacity: imgUploading ? 0.6 : 1, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {imgUploading ? 'Mengunggah…' : '📷 Upload Gambar'}
                      <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleImageChange} disabled={imgUploading} />
                    </label>
                    <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 6 }}>JPG, PNG, WEBP · Maks 5MB. Gambar akan tampil di katalog produk.</p>
                  </div>
                )}
                {imgError && <p style={{ fontSize: 11, color: 'var(--red)', marginTop: 6 }}>⚠ {imgError}</p>}
              </div>

              <div>
                <span className="mp-lbl">Deskripsi Produk (untuk meyakinkan pembeli)</span>
                <textarea
                  className="mp-in"
                  rows={5}
                  value={f.description}
                  onChange={(e) => setF({ ...f, description: e.target.value })}
                  placeholder={"Contoh:\n• Kompatibel untuk Avanza 2015-2022, Xenia, Veloz\n• Bahan: Semi-metallic, tahan panas hingga 350°C\n• Garansi 6 bulan / 20.000 km\n• Termasuk wear indicator\n\nDeskripsi detail meningkatkan kepercayaan pembeli dan mengurangi pertanyaan di WA."}
                />
                <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 4 }}>Gunakan enter untuk paragraf baru. Maks ~2000 karakter.</p>
              </div>

              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: 'var(--mu)' }}>
                <input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} />
                Aktif dijual di katalog customer
              </label>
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