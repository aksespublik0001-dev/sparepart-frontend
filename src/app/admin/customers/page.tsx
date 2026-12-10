'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, RefreshCw, Users, Package, Wallet, Phone, Mail, Calendar } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { adminApi, rupiah, tgl, type AdminCustomer, type AdminOrder } from '@/lib/admin-api';
import { Drawer, Empty, Skeleton, useToast, StatusBadge } from '@/components/admin/ui';

export default function AdminCustomers() {
  const { user } = useAuth();
  const { push } = useToast();
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<AdminCustomer | null>(null);

  const load = () => {
    const token = getToken(); if (!token) return;
    setLoading(true); setError('');
    Promise.all([adminApi.customers(token), adminApi.orders(token)])
      .then(([c, o]) => { setCustomers(c); setOrders(o); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);

  const filtered = useMemo(() => {
    if (!q.trim()) return customers;
    const s = q.trim().toLowerCase();
    return customers.filter((c) =>
      c.full_name.toLowerCase().includes(s) ||
      c.phone.includes(s) ||
      (c.email ?? '').toLowerCase().includes(s)
    );
  }, [customers, q]);

  const totals = useMemo(() => ({
    total: customers.length,
    active: customers.filter((c) => c.order_count > 0).length,
    revenue: customers.reduce((s, c) => s + c.total_spent, 0),
  }), [customers]);

  const customerOrders = useMemo(() => {
    if (!selected) return [];
    return orders.filter((o) => o.customer_phone === selected.phone || o.customer_name === selected.full_name)
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  }, [selected, orders]);

  if (user?.role !== 'admin') return null;

  const initials = (n: string) => n.split(' ').map((p) => p.charAt(0)).slice(0, 2).join('').toUpperCase();
  const hues = ['var(--amber)', 'var(--blue)', 'var(--green)', 'var(--violet)', 'var(--red)', 'var(--teal)'];

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4 flex-wrap fade-up">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] mb-1" style={{ color: 'var(--amber)' }}>PELANGGAN</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Customer</h1>
        </div>
        <button className="a-btn a-btn-sm" onClick={load}><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 fade-up" style={{ animationDelay: '60ms' }}>
        <div className="a-card p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(61,155,255,0.14)', color: 'var(--blue)' }}><Users size={18} /></span>
          <div>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Total customer</p>
            <p className="text-2xl font-extrabold mono">{totals.total}</p>
          </div>
        </div>
        <div className="a-card p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(61,220,132,0.14)', color: 'var(--green)' }}><Package size={18} /></span>
          <div>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Sudah belanja</p>
            <p className="text-2xl font-extrabold mono">{totals.active}</p>
          </div>
        </div>
        <div className="a-card p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,176,32,0.14)', color: 'var(--amber)' }}><Wallet size={18} /></span>
          <div>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Total revenue</p>
            <p className="text-xl font-extrabold mono">{rupiah(totals.revenue)}</p>
          </div>
        </div>
      </div>

      <div className="a-card p-4 fade-up" style={{ animationDelay: '100ms' }}>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
          <input className="a-input pl-9" placeholder="Cari nama / HP / email…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {error && <div className="a-card p-4 text-sm flex justify-between items-center" style={{ borderColor: 'var(--red)', color: 'var(--red)' }}>{error}<button className="a-btn a-btn-sm" onClick={load}>Coba lagi</button></div>}

      <div className="a-card overflow-hidden fade-up" style={{ animationDelay: '140ms' }}>
        {loading ? <div className="p-5 space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} h={70} />)}</div>
          : filtered.length === 0 ? <Empty text="Tidak ada customer yang cocok." icon={<Users size={40} />} />
          : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-3">
              {filtered.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => { setSelected(c); push({ kind: 'info', title: `Riwayat order ${c.full_name}`, desc: `${c.order_count} order tercatat` }); }}
                  className="a-card p-4 text-left hover:border-[var(--amber)] transition-all cursor-pointer group"
                  style={{ animation: `fadeUp 0.4s ${i * 30}ms both` }}
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0"
                      style={{ background: hues[i % hues.length], color: '#0a0e13' }}>
                      {initials(c.full_name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold truncate">{c.full_name}</p>
                      <p className="text-xs mono truncate" style={{ color: 'var(--muted)' }}>{c.phone}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
                      <Package size={12} /><span>{c.order_count} order</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--amber)' }}>
                      <Wallet size={12} /><span className="mono">{rupiah(c.total_spent)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 col-span-2" style={{ color: 'var(--muted)' }}>
                      <Mail size={12} /><span className="truncate">{c.email ?? '—'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 col-span-2" style={{ color: 'var(--muted)' }}>
                      <Calendar size={12} /><span>Daftar {tgl(c.created_at)}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
      </div>

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected && (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0"
            style={{ background: 'var(--amber)', color: '#0a0e13' }}>
            {initials(selected.full_name)}
          </div>
          <div>
            <p className="font-bold">{selected.full_name}</p>
            <p className="text-xs mono flex items-center gap-2" style={{ color: 'var(--muted)' }}>
              <Phone size={11} />{selected.phone}
              {selected.email && <><span>·</span><Mail size={11} />{selected.email}</>}
            </p>
          </div>
        </div>
      )}>
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="a-card p-3">
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Total order</p>
                <p className="text-xl font-extrabold mono">{selected.order_count}</p>
              </div>
              <div className="a-card p-3">
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Total belanja</p>
                <p className="text-xl font-extrabold mono" style={{ color: 'var(--amber)' }}>{rupiah(selected.total_spent)}</p>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold tracking-wider mb-3" style={{ color: 'var(--muted)' }}>RIWAYAT ORDER</p>
              {customerOrders.length === 0 ? (
                <p className="text-sm text-center py-8" style={{ color: 'var(--muted)' }}>Belum ada order.</p>
              ) : (
                <div className="space-y-2">
                  {customerOrders.map((o) => (
                    <a key={o.id} href={`/admin/orders?q=${encodeURIComponent(o.order_number)}`}
                      className="a-card p-3 flex items-center justify-between gap-3 hover:border-[var(--amber)] transition-colors block">
                      <div className="min-w-0">
                        <p className="mono text-sm font-bold" style={{ color: 'var(--amber)' }}>{o.order_number}</p>
                        <p className="text-xs" style={{ color: 'var(--muted)' }}>{tgl(o.created_at)} · {o.items.length} item</p>
                      </div>
                      <div className="text-right shrink-0">
                        <StatusBadge status={o.status} />
                        <p className="mono font-bold mt-1">{rupiah(o.total_amount)}</p>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}