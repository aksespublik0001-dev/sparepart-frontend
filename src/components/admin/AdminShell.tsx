'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  LayoutDashboard, ClipboardList, Package, Tags, Factory, Car, Truck,
  Users, LogOut, Menu, X, Wrench, ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { apiFetch } from '@/lib/api';
import { ToastProvider } from '@/components/admin/ui';

const NAV = [
  { href: '/admin', label: 'Ringkasan', icon: LayoutDashboard, group: 'OPERASIONAL', tab: null },
  { href: '/admin/orders', label: 'Order', icon: ClipboardList, group: 'OPERASIONAL', tab: null },
  { href: '/admin/catalog', label: 'Kategori', icon: Tags, group: 'MASTER DATA', tab: 'categories' },
  { href: '/admin/catalog', label: 'Merk', icon: Factory, group: 'MASTER DATA', tab: 'brands' },
  { href: '/admin/catalog', label: 'Kendaraan', icon: Car, group: 'MASTER DATA', tab: 'vehicles' },
  { href: '/admin/catalog', label: 'Ekspedisi', icon: Truck, group: 'MASTER DATA', tab: 'couriers' },
  { href: '/admin/products', label: 'Produk', icon: Package, group: 'KATALOG', tab: null },
  { href: '/admin/customers', label: 'Customer', icon: Users, group: 'PELANGGAN', tab: null },
];

function isActive(nav: typeof NAV[number], pathname: string, search: URLSearchParams) {
  if (nav.tab) {
    return pathname === '/admin/catalog' && search.get('tab') === nav.tab;
  }
  if (nav.href === '/admin') return pathname === '/admin';
  return pathname.startsWith(nav.href);
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [navOpen, setNavOpen] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [clock, setClock] = useState('');

  useEffect(() => {
    const tick = () => setClock(new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    const ping = () => apiFetch('/api/categories').then(() => alive && setOnline(true)).catch(() => alive && setOnline(false));
    ping();
    const t = setInterval(ping, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, user, router]);
  useEffect(() => { setNavOpen(false); }, [pathname, search]);

  if (loading || !user) {
    return (
      <div className="admin-shell flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Wrench size={36} className="mx-auto mb-3" style={{ color: 'var(--amber)' }} />
          <p className="text-sm" style={{ color: 'var(--muted)' }}>Menyiapkan garage console…</p>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="admin-shell flex items-center justify-center min-h-screen p-6">
        <div className="a-card max-w-md w-full p-8 text-center fade-up">
          <div className="hazard h-1.5 -mx-8 -mt-8 mb-6 rounded-t-[14px]" />
          <ShieldAlert size={40} className="mx-auto mb-4" style={{ color: 'var(--red)' }} />
          <h1 className="text-xl font-bold mb-2">Akses Ditolak</h1>
          <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>
            Halaman ini khusus administrator. Akun <strong style={{ color: 'var(--text)' }}>{user.full_name}</strong> berperan sebagai customer.
          </p>
          <div className="flex gap-2 justify-center">
            <Link href="/" className="a-btn">Ke Toko</Link>
            <button className="a-btn a-btn-danger" onClick={logout}>Ganti Akun</button>
          </div>
        </div>
      </div>
    );
  }

  const groups = ['OPERASIONAL', 'MASTER DATA', 'KATALOG', 'PELANGGAN'];

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="hazard h-1.5 shrink-0" />
      <div className="px-5 py-5 flex items-center gap-3 border-b" style={{ borderColor: 'var(--line)' }}>
        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'linear-gradient(135deg,var(--amber),var(--amber2))', color: '#1a1206' }}>
          <Wrench size={18} />
        </div>
        <div>
          <p className="font-extrabold leading-tight">SparepartKu</p>
          <p className="text-[10px] font-bold tracking-[0.2em]" style={{ color: 'var(--amber)' }}>GARAGE CONSOLE</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((g) => (
          <div key={g}>
            <p className="px-2 text-[10px] font-bold tracking-[0.18em] mb-2" style={{ color: '#64788f' }}>{g}</p>
            <div className="space-y-1">
              {NAV.filter((n) => n.group === g).map((n) => {
                const active = isActive(n, pathname, search);
                const Icon = n.icon;
                const href = n.tab ? `${n.href}?tab=${n.tab}` : n.href;
                return (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
                    style={active
                      ? { background: 'rgba(255,176,32,0.13)', color: 'var(--amber)', border: '1px solid rgba(255,176,32,0.4)' }
                      : { color: 'var(--muted)', border: '1px solid transparent' }}
                  >
                    <Icon size={17} />
                    <span className="truncate">{n.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="px-4 py-4 border-t space-y-3" style={{ borderColor: 'var(--line)' }}>
        <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider" style={{ color: 'var(--muted)' }}>
          <span className={`led ${online === null ? 'led-warn' : online ? 'led-live' : 'led-off'}`} />
          API {online === null ? 'MENGECEK…' : online ? 'ONLINE' : 'OFFLINE'}
          <span className="ml-auto mono font-normal">{clock}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: 'var(--surface2)', border: '1px solid var(--line2)', color: 'var(--amber)' }}>
            {user.full_name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{user.full_name}</p>
            <p className="text-[10px]" style={{ color: 'var(--muted)' }}>Administrator</p>
          </div>
          <button className="a-btn a-btn-ghost a-btn-sm" onClick={logout} aria-label="Logout"><LogOut size={15} /></button>
        </div>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="admin-shell flex min-h-screen">
        <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen border-r" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
          {sidebar}
        </aside>

        {navOpen && (
          <div className="fixed inset-0 z-[80] lg:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setNavOpen(false)} />
            <aside className="drawer-in absolute left-0 top-0 h-full w-[280px]" style={{ background: 'var(--surface)', borderRight: '1px solid var(--line2)' }}>
              <button className="a-btn a-btn-ghost a-btn-sm absolute right-2 top-4 z-10" onClick={() => setNavOpen(false)} aria-label="Tutup menu"><X size={18} /></button>
              {sidebar}
            </aside>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-[70] lg:hidden flex items-center gap-3 px-4 h-14 border-b" style={{ borderColor: 'var(--line)', background: 'rgba(10,14,19,0.9)', backdropFilter: 'blur(8px)' }}>
            <button className="a-btn a-btn-ghost a-btn-sm" onClick={() => setNavOpen(true)} aria-label="Buka menu"><Menu size={20} /></button>
            <p className="font-bold text-sm">Garage Console</p>
            <span className={`led ml-auto ${online ? 'led-live' : 'led-off'}`} />
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}