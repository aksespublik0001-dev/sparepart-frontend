'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { X, AlertTriangle, CheckCircle2, Info, Inbox } from 'lucide-react';
import { STATUS_META, type OrderStatus } from '@/lib/admin-api';

/* ---------- Toast ---------- */
export interface Toast {
  id: number;
  kind: 'success' | 'error' | 'info';
  title: string;
  desc?: string;
  action?: { label: string; onClick: () => void };
}
const ToastCtx = createContext<{ push: (t: Omit<Toast, 'id'>) => void }>({ push: () => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(1);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = idRef.current++;
    setToasts((s) => [...s, { ...t, id }]);
    setTimeout(() => setToasts((s) => s.filter((x) => x.id !== id)), t.action ? 8000 : 5000);
  }, []);
  const icons = { success: CheckCircle2, error: AlertTriangle, info: Info };
  const hues = { success: 'var(--green)', error: 'var(--red)', info: 'var(--blue)' };
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[min(380px,calc(100vw-2rem))]">
        {toasts.map((t) => {
          const Icon = icons[t.kind];
          return (
            <div key={t.id} className="a-card toast-in p-3.5 flex gap-3 items-start" style={{ borderColor: hues[t.kind] }}>
              <Icon size={18} style={{ color: hues[t.kind], flexShrink: 0, marginTop: 2 }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{t.title}</p>
                {t.desc && <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{t.desc}</p>}
                {t.action && (
                  <button
                    className="a-btn a-btn-sm mt-2"
                    onClick={() => { t.action!.onClick(); setToasts((s) => s.filter((x) => x.id !== t.id)); }}
                  >
                    {t.action.label}
                  </button>
                )}
              </div>
              <button className="a-btn-ghost a-btn a-btn-sm" aria-label="Tutup" onClick={() => setToasts((s) => s.filter((x) => x.id !== t.id))}>
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Badge status ---------- */
export function StatusBadge({ status }: { status: OrderStatus }) {
  const m = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-bold uppercase tracking-wide"
      style={{ color: m.hue, background: `color-mix(in srgb, ${m.hue} 14%, transparent)`, border: `1px solid color-mix(in srgb, ${m.hue} 45%, transparent)` }}
    >
      <span className={`led ${status === 'pending' ? 'led-warn' : status === 'cancelled' ? 'led-off' : 'led-live'}`} style={status !== 'pending' && status !== 'cancelled' ? { background: m.hue, boxShadow: `0 0 8px ${m.hue}` } : undefined} />
      {m.label}
    </span>
  );
}

/* ---------- Drawer ---------- */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90]">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <aside className="drawer-in absolute right-0 top-0 h-full w-[min(560px,100vw)] flex flex-col" style={{ background: 'var(--surface)', borderLeft: '1px solid var(--line2)' }}>
        <div className="hazard h-1.5 shrink-0" />
        <header className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--line)' }}>
          <div className="min-w-0">{title}</div>
          <button className="a-btn a-btn-ghost a-btn-sm" onClick={onClose} aria-label="Tutup drawer"><X size={18} /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}

/* ---------- Modal & Confirm ---------- */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <div className={`modal-in a-card relative w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[88vh] overflow-y-auto`}>
        <div className="hazard h-1.5" />
        <header className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--line)' }}>
          <h3 className="font-bold text-lg">{title}</h3>
          <button className="a-btn a-btn-ghost a-btn-sm" onClick={onClose} aria-label="Tutup modal"><X size={18} /></button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Confirm({ open, onClose, onConfirm, title, desc, busy }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; desc: string; busy?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="flex gap-3 items-start">
        <AlertTriangle size={22} style={{ color: 'var(--red)', flexShrink: 0 }} />
        <p className="text-sm" style={{ color: 'var(--muted)' }}>{desc}</p>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button className="a-btn" onClick={onClose}>Batal</button>
        <button className="a-btn a-btn-danger" disabled={busy} onClick={onConfirm}>{busy ? 'Memproses…' : 'Ya, Lanjutkan'}</button>
      </div>
    </Modal>
  );
}

/* ---------- Kecil ---------- */
export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted)' }}>{label}</span>
      {children}
      {hint && <span className="block text-[11px] mt-1" style={{ color: '#64788f' }}>{hint}</span>}
    </label>
  );
}

export function Empty({ text, icon }: { text: string; icon?: React.ReactNode }) {
  return (
    <div className="py-16 text-center">
      <div className="flex justify-center mb-3" style={{ color: 'var(--line2)' }}>{icon ?? <Inbox size={40} />}</div>
      <p className="text-sm" style={{ color: 'var(--muted)' }}>{text}</p>
    </div>
  );
}

export function Skeleton({ h = 16, w = '100%' }: { h?: number; w?: string }) {
  return <div className="skeleton" style={{ height: h, width: w }} />;
}

export function useCountUp(target: number, dur = 700) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(target); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, dur]);
  return v;
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-1.5 mt-4">
      <button className="a-btn a-btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>←</button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <button key={p} className={`a-btn a-btn-sm ${p === page ? 'a-btn-primary' : ''}`} onClick={() => onPage(p)}>{p}</button>
      ))}
      <button className="a-btn a-btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>→</button>
    </div>
  );
}