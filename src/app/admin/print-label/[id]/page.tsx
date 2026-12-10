'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Printer, X } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { apiFetch } from '@/lib/api';

const css = `
.pl-wrap{min-height:100vh;background:#525659;padding:24px 12px;font-family:Arial,Helvetica,sans-serif}
.pl-bar{max-width:100mm;margin:0 auto 14px;display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap}
.pl-btn{display:inline-flex;align-items:center;gap:6px;background:#1a73e8;color:#fff;border:0;border-radius:6px;padding:9px 16px;font-size:13px;font-weight:700;cursor:pointer}
.pl-btn.ghost{background:#fff;color:#333;border:1px solid #bbb}
.pl-hint{max-width:100mm;margin:10px auto 0;text-align:center;color:#e8eaed;font-size:11px;line-height:1.5}
.pl-sheet{width:100mm;min-height:150mm;margin:0 auto;background:#fff;color:#000;box-shadow:0 4px 18px rgba(0,0,0,.45)}
.pl-label{width:100mm;height:150mm;box-sizing:border-box;padding:5mm 6mm;border:2.5mm solid #000;display:flex;flex-direction:column}
.pl-head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #000;padding-bottom:2mm}
.pl-shop{font-size:15pt;font-weight:900;letter-spacing:.5px;line-height:1.1}
.pl-shop small{display:block;font-size:7.5pt;font-weight:400;letter-spacing:0;margin-top:1mm}
.pl-meta{text-align:right;font-size:8pt;line-height:1.45}
.pl-meta b{font-size:9.5pt;font-family:'Courier New',monospace}
.pl-to{padding:3mm 0 2mm}
.pl-cap{font-size:8pt;font-weight:700;letter-spacing:2px;margin-bottom:2mm}
.pl-name{font-size:15pt;font-weight:900;line-height:1.15;margin-bottom:1.5mm;text-transform:uppercase}
.pl-phone{font-size:10.5pt;font-weight:700;font-family:'Courier New',monospace;margin-bottom:2mm}
.pl-addr{font-size:11.5pt;line-height:1.45;font-weight:600}
.pl-items{border-top:1px dashed #000;padding-top:2mm;line-height:1.35;margin-top:auto}
.pl-items b{letter-spacing:1px}
.pl-foot{border-top:2px solid #000;padding-top:2mm;display:flex;justify-content:space-between;gap:3mm;font-size:8pt;line-height:1.4}
.pl-foot .pl-kiri{flex:1}
.pl-foot b{font-size:9pt}
.pl-err{max-width:100mm;margin:40px auto;background:#fff;border:2px solid #c00;color:#c00;padding:16px;font-size:13px;text-align:center}
@media print{
  .pl-bar,.pl-hint{display:none!important}
  .pl-wrap{background:#fff;padding:0}
  .pl-sheet{box-shadow:none;width:auto;min-height:0}
  .pl-label{border-width:2mm;height:146mm}
  @page{size:100mm 150mm;margin:0}
}
`;

function itemFontSize(n: number): string {
  if (n <= 8) return '8pt';
  if (n <= 16) return '7pt';
  if (n <= 24) return '6pt';
  return '5.5pt';
}
const MAX_ROWS = 30;

function LabelInner() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [order, setOrder] = useState<any | null>(null);
  const [fallbackAddr, setFallbackAddr] = useState<any | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [msg, setMsg] = useState('');
  const token = typeof window !== 'undefined' ? getToken() : null;

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace('/admin'); return; }
    if (user.role !== 'admin') { router.replace('/'); return; }
    if (!token || !id) return;

    let alive = true;
    (async () => {
      try {
        const H = { Authorization: `Bearer ${token}` };
        const r = await apiFetch<any>('/api/admin/orders?page=1&limit=1000', { headers: H });
        const list = Array.isArray(r?.orders) ? r.orders : [];
        const found = list.find((o: any) => o.id === id);
        if (!alive) return;
        if (!found) { setState('error'); setMsg('Order tidak ditemukan.'); return; }

        let fb: any = null;
        if (!found.addresses && found.user_id) {
          try {
            const ru = await apiFetch<any>('/api/admin/users', { headers: H });
            const u = (ru.users ?? []).find((x: any) => x.id === found.user_id);
            fb = u?.addresses?.find((a: any) => a.is_default) ?? u?.addresses?.[0] ?? null;
          } catch { fb = null; }
        }
        if (!alive) return;
        setOrder(found);
        setFallbackAddr(fb);
        setState('ready');
      } catch (e: any) {
        if (!alive) return;
        setState('error');
        setMsg(e?.message || 'Gagal memuat data label.');
      }
    })();
    return () => { alive = false; };
  }, [user, loading, token, id, router]);

  useEffect(() => {
    if (state === 'ready' && (order?.addresses || fallbackAddr)) {
      const t = setTimeout(() => window.print(), 500);
      return () => clearTimeout(t);
    }
  }, [state, order, fallbackAddr]);

  if (loading || state === 'loading') {
    return (
      <div className="pl-wrap">
        <style>{css}</style>
        <div className="pl-err" style={{ borderColor: '#666', color: '#333' }}>Menyiapkan label…</div>
      </div>
    );
  }

  if (state === 'error' || !order) {
    return (
      <div className="pl-wrap">
        <style>{css}</style>
        <div className="pl-err">{msg || 'Gagal memuat data label.'}</div>
      </div>
    );
  }

  const addr = order.addresses ?? fallbackAddr;
  const items: any[] = order.order_items ?? [];
  const totalQty = items.reduce((s: number, i: any) => s + Number(i.quantity || 0), 0);
  const shownItems = items.length > MAX_ROWS ? items.slice(0, MAX_ROWS - 1) : items;
  const hiddenCount = items.length - shownItems.length;
  const tglOrder = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(order.created_at));

  return (
    <div className="pl-wrap">
      <style>{css}</style>

      <div className="pl-bar">
        <button className="pl-btn" onClick={() => window.print()}><Printer size={15} /> Cetak / Simpan PDF</button>
        <button className="pl-btn ghost" onClick={() => window.close()}><X size={15} /> Tutup</button>
      </div>

      <div className="pl-sheet">
        <div className="pl-label">
          <div className="pl-head">
            <div className="pl-shop">
              SPAREPARTKU
              <small>Toko Sparepart Online<br />Jl. Raya Otomotif No. 88, Jakarta<br />HP/WA: 0811-1111-1111</small>
            </div>
            <div className="pl-meta">
              <b>{order.order_number}</b><br />
              {tglOrder}<br />
              {order.couriers?.name ?? 'Kurir: -'}
            </div>
          </div>

          {addr ? (
            <div className="pl-to">
              <div className="pl-cap">KEPADA YTH :</div>
              <div className="pl-name">{addr.recipient_name}</div>
              <div className="pl-phone">HP: {addr.phone || '-'}</div>
              <div className="pl-addr">
                {addr.address}<br />
                {addr.city}{addr.province ? `, ${addr.province}` : ''} {addr.postal_code || ''}
              </div>
            </div>
          ) : (
            <div className="pl-to">
              <div className="pl-cap">KEPADA YTH :</div>
              <div className="pl-addr" style={{ color: '#c00' }}>
                Order ini tidak menyimpan alamat dan customer tidak punya alamat terdaftar.
              </div>
            </div>
          )}

          <div className="pl-items" style={{ fontSize: itemFontSize(items.length) }}>
            <b>ISI PAKET ({items.length} jenis / {totalQty} pcs):</b><br />
            {shownItems.map((i: any) => (
              <span key={i.id}>- {i.product_name} [{i.sku}] ({i.quantity}x)<br /></span>
            ))}
            {hiddenCount > 0 && <span>- …+{hiddenCount} jenis item lain<br /></span>}
            {items.length === 0 && <span>- (tidak ada data item)<br /></span>}
          </div>

          <div className="pl-foot">
            <div className="pl-kiri">
              <b>PENGIRIM:</b> SparepartKu<br />
              Terima kasih telah berbelanja.
            </div>
            <div style={{ textAlign: 'right' }}>
              <b>{totalQty} PCS</b><br />
              Mohon cek isi paket<br />sebelum diterima.
            </div>
          </div>
        </div>
      </div>

      <p className="pl-hint">
        Ukuran label 100 × 150 mm. Untuk printer thermal pilih paper size 100×150 mm; untuk kertas A4 pilih “Actual size / 100%” lalu gunting sesuai garis tepi.
      </p>
    </div>
  );
}

export default function PrintLabelPage() {
  return (
    <Suspense fallback={<div className="pl-wrap"><style>{css}</style><div className="pl-err" style={{ borderColor: '#666', color: '#333' }}>Menyiapkan label…</div></div>}>
      <LabelInner />
    </Suspense>
  );
}