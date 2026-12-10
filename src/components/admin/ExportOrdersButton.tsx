'use client';

import { useState } from 'react';
import { FileSpreadsheet, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { exportOrdersToExcel, type ExportOrder } from '@/lib/exportOrdersExcel';

export function ExportOrdersButton({ orders }: { orders?: ExportOrder[] }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const run = async () => {
    setBusy(true);
    setMsg('');
    try {
      let data = orders;
      if (!data) {
        const token = getToken();
        const r = await apiFetch<any>('/api/admin/orders', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        data = (r.orders ?? r ?? []) as ExportOrder[];
      }
      const n = exportOrdersToExcel(data);
      setMsg(`${n} baris terunduh.`);
      setTimeout(() => setMsg(''), 3000);
    } catch (e: any) {
      setMsg(e.message || 'Gagal mengunduh Excel.');
      setTimeout(() => setMsg(''), 4000);
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-md bg-[#217346] px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1a5c38] active:bg-[#144a2d] disabled:opacity-60"
        title="Unduh order yang sedang tampil ke file Excel"
      >
        {busy ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />}
        Download Excel
      </button>
      {msg && <span className="text-xs text-emerald-400">{msg}</span>}
    </span>
  );
}