'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Banknote, ClipboardList, Users, Truck, Package, TrendingUp } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { apiFetch } from '@/lib/api';

const rupiah = (n: number) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const PAID_LIKE = ['paid', 'shipped', 'delivered'];

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const token = typeof window !== 'undefined' ? getToken() : null;
  const H: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  // Waktu "hari ini" dibaca sekali di client setelah mount,
  // supaya tidak ada new Date() yang dievaluasi saat prerender.
  useEffect(() => {
    setNow(new Date());
  }, []);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    Promise.all([
      apiFetch<any>('/api/admin/orders?page=1&limit=500', { headers: H }),
      apiFetch<any>('/api/admin/users', { headers: H }),
    ])
      .then(([o, u]) => {
        setOrders(Array.isArray(o) ? o : (o.orders ?? []));
        setCustomers(Array.isArray(u) ? u : (u.users ?? []));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [user]);

  const stats = useMemo(() => {
    const revenue = orders.filter((o) => PAID_LIKE.includes(o.status)).reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const pending = orders.filter((o) => o.status === 'pending').length;
    const toProcess = orders.filter((o) => o.status === 'paid').length;
    const inTransit = orders.filter((o) => o.status === 'shipped').length;
    const customerCount = customers.filter((c) => (c.role ?? 'customer') === 'customer').length || customers.length;

    const qtyMap = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      for (const it of o.order_items ?? []) {
        const cur = qtyMap.get(it.product_id) ?? { name: it.product_name, qty: 0, revenue: 0 };
        cur.qty += Number(it.quantity || 0);
        cur.revenue += Number(it.subtotal || 0);
        qtyMap.set(it.product_id, cur);
      }
    }
    const top = [...qtyMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);

    const days: { key: string; label: string; value: number }[] = [];
    if (now) {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime());
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const value = orders
          .filter((o) => PAID_LIKE.includes(o.status) && new Date(o.created_at).toISOString().slice(0, 10) === key)
          .reduce((s, o) => s + Number(o.total_amount || 0), 0);
        days.push({ key, label: new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(d), value });
      }
    }
    return { revenue, pending, toProcess, inTransit, customerCount, top, days };
  }, [orders, customers, now]);

  if (loading || !user || user.role !== 'admin') {
    return <div className="min-h-screen bg-[#2b2b2b] text-gray-300 flex items-center justify-center">Memuat…</div>;
  }

  const maxDay = Math.max(1, ...stats.days.map((d) => d.value));
  const maxTop = Math.max(1, ...stats.top.map((t) => t.qty));
  const todayLabel = now ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(now) : '';

  const card = 'rounded-lg border border-[#6b6b6b] bg-[#313131] p-4';
  const cards = [
    { icon: Banknote, label: 'Omzet Terkonfirmasi', value: rupiah(stats.revenue), color: 'text-green-400' },
    { icon: ClipboardList, label: 'Menunggu Bayar', value: String(stats.pending), color: 'text-amber-400' },
    { icon: Package, label: 'Perlu Diproses', value: String(stats.toProcess), color: 'text-blue-400' },
    { icon: Truck, label: 'Sedang Dikirim', value: String(stats.inTransit), color: 'text-violet-400' },
    { icon: Users, label: 'Customer Terdaftar', value: String(stats.customerCount), color: 'text-gray-200' },
  ];

  return (
    <div className="min-h-screen bg-[#2b2b2b] text-gray-100">
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[#6b6b6b] bg-[#262626] px-5 py-3">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-gray-400 hover:text-white"><ArrowLeft size={18} /></Link>
          <span className="font-extrabold tracking-wide">DASHBOARD</span>
        </div>
        <span className="text-xs text-gray-400">{todayLabel}</span>
      </div>

      <div className="p-5 space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {cards.map((c) => (
            <div key={c.label} className={card}>
              <div className="flex items-center gap-2 text-gray-400">
                <c.icon size={14} />
                <span className="text-[11px] font-bold tracking-wide">{c.label.toUpperCase()}</span>
              </div>
              <p className={`mt-2 text-xl font-extrabold ${c.color}`}>{c.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={card}>
            <p className="mb-4 flex items-center gap-2 text-[11px] font-bold tracking-wide text-gray-400">
              <TrendingUp size={14} /> OMSET 7 HARI TERAKHIR
            </p>
            {stats.days.length === 0 ? (
              <div className="h-40" />
            ) : (
              <div className="flex items-end gap-2 h-40">
                {stats.days.map((d) => (
                  <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-[10px] text-gray-400">{d.value > 0 ? rupiah(d.value).replace('Rp ', '') : ''}</span>
                    <div
                      className="w-full rounded-t bg-blue-500/70 transition-colors hover:bg-blue-400"
                      style={{ height: `${Math.max(4, (d.value / maxDay) * 100)}%` }}
                      title={`${d.label}: ${rupiah(d.value)}`}
                    />
                    <span className="text-[10px] text-gray-500">{d.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={card}>
            <p className="mb-4 text-[11px] font-bold tracking-wide text-gray-400">PRODUK TERLARIS</p>
            {stats.top.length === 0 ? (
              <p className="py-10 text-center text-sm text-gray-500">Belum ada penjualan tercatat.</p>
            ) : (
              <div className="space-y-3">
                {stats.top.map((t) => (
                  <div key={t.name}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="truncate pr-2">{t.name}</span>
                      <span className="shrink-0 text-gray-400">{t.qty} pcs · {rupiah(t.revenue)}</span>
                    </div>
                    <div className="h-2 rounded bg-[#3a3a3a]">
                      <div className="h-2 rounded bg-green-500/70" style={{ width: `${(t.qty / maxTop) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}