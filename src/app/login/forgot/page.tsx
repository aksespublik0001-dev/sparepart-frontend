'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Phone, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';
import { getStoreSettings } from '@/lib/storeSettings';

const inputCls =
  'h-11 w-full rounded-lg border border-[#D8CFC2] bg-white pl-10 pr-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40';

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [storeName, setStoreName] = useState('SparepartKu');
  const [logoUrl, setLogoUrl] = useState('');

  useEffect(() => {
    getStoreSettings().then((s) => {
      setStoreName(s.store_name || 'SparepartKu');
      setLogoUrl(s.logo_url);
    });
  }, []);

  const submit = async () => {
    setError('');
    setSuccess('');
    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (!cleanPhone) {
      setError('Nomor HP wajib diisi.');
      return;
    }
    if (cleanPhone.length < 9 || cleanPhone.length > 15) {
      setError('Nomor HP tidak valid (9–15 digit).');
      return;
    }
    setSubmitting(true);
    try {
      const r = await apiFetch<any>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone }),
      });
      setSuccess(r.message || 'Kode OTP telah dikirim.');
      // Redirect ke halaman reset setelah 1.5 detik
      setTimeout(() => {
        router.push(`/login/reset?phone=${cleanPhone}`);
      }, 1500);
    } catch (e: any) {
      setError(e.message || 'Gagal mengirim OTP. Periksa nomor HP Anda.');
      setSubmitting(false);
    }
  };

  return (
    <div className="sp-ambient flex min-h-screen items-center justify-center py-10">
      <div className="w-full max-w-md px-4">
        <Link href="/login" className="mb-5 inline-flex items-center gap-1.5 text-sm text-[#57534E] transition hover:text-[#B45309]">
          <ArrowLeft size={14} /> Kembali ke login
        </Link>

        <div className="overflow-hidden rounded-2xl border border-[#E7E0D6] bg-[#FFFDFA] shadow-[0_24px_60px_-30px_rgba(13,43,78,0.45)]">
          <div className="bg-gradient-to-r from-[#081C33] via-[#0D2B4E] to-[#123A66] px-8 py-6">
            <div className="flex items-center gap-3">
              {logoUrl ? (
                <img src={logoUrl} alt={storeName} className="h-10 w-10 rounded-lg object-contain" />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-orange-700 to-amber-700 text-lg font-bold text-white shadow-[0_0_14px_rgba(194,65,12,0.6)]">
                  {storeName.charAt(0)}
                </div>
              )}
              <h1 className="text-2xl font-bold tracking-tight text-white">Lupa Password</h1>
            </div>
            <div className="mt-4 h-[2px] w-full bg-gradient-to-r from-orange-600 via-amber-400 to-orange-700" />
          </div>

          <div className="space-y-5 px-8 py-8">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" /> {error}
              </div>
            )}
            {success && (
              <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> {success}
              </div>
            )}

            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
              <p className="font-semibold">Cara reset password:</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs">
                <li>Masukkan nomor HP yang terdaftar</li>
                <li>Kami akan kirim kode OTP (6 digit)</li>
                <li>Masukkan OTP + password baru</li>
                <li>Login dengan password baru</li>
              </ol>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                Nomor HP Terdaftar <span className="text-orange-600">*</span>
              </span>
              <div className="relative">
                <Phone size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                <input
                  className={inputCls}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
                />
              </div>
              <p className="mt-1 text-xs text-[#A8A29E]">Kode OTP akan dikirim ke nomor ini.</p>
            </label>

            <Button
              className="h-12 w-full rounded-lg bg-blue-600 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)] transition hover:bg-blue-500 active:bg-blue-700"
              onClick={submit}
              disabled={submitting}
            >
              {submitting ? (<><Loader2 size={16} className="mr-2 animate-spin" />Mengirim OTP…</>) : 'Kirim Kode OTP'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}