'use client';

import { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function CancelOrderModal({
  open, orderNumber, busy, onClose, onConfirm,
}: {
  open: boolean; orderNumber: string; busy: boolean;
  onClose: () => void; onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 text-red-600">
            <AlertTriangle size={20} />
            <h3 className="font-bold text-gray-900">Batalkan Order?</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700" aria-label="Tutup"><X size={18} /></button>
        </div>
        <p className="text-sm text-gray-600 mb-1">Order <span className="font-mono font-bold text-gray-900">{orderNumber}</span> akan dibatalkan.</p>
        <p className="text-xs text-gray-500 mb-4">Pembatalan hanya untuk order yang belum dibayar. Setelah dibatalkan, keranjang tidak otomatis terisi ulang.</p>
        <label className="block text-xs font-semibold text-gray-600 mb-1">Alasan (opsional)</label>
        <textarea
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Contoh: salah pilih barang, mau ganti alamat…"
        />
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" className="text-gray-700" onClick={onClose}>Tidak, Lanjutkan Order</Button>
          <Button className="bg-red-600 hover:bg-red-700 text-white" disabled={busy} onClick={() => onConfirm(reason.trim())}>
            {busy ? 'Membatalkan…' : 'Ya, Batalkan Order'}
          </Button>
        </div>
      </div>
    </div>
  );
}