'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2, Phone, ShieldCheck, AlertTriangle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';
import { getStoreSettings } from '@/lib/storeSettings';

const inputCls =
  'h-11 w-full rounded-lg border border-[#D8CFC2] bg-white pl-10 pr-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40';

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phoneFromQuery = searchParams.get('phone') || '';

  const [phone, setPhone] = useState(phoneFromQuery);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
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
    const cleanCode = code.trim();

    if (!cleanPhone) { setError('Nomor HP wajib diisi.'); return; }
    if (cleanCode.length !== 6) { setError('Kode OTP harus 6 digit.'); return; }
    if (!newPassword) { setError('Password baru wajib diisi.'); return; }
    if (newPassword.length < 6) { setError('Password minimal 6 karakter.'); return; }
    if (newPassword !== confirmPassword) { setError('Konfirmasi password tidak cocok.'); return; }

    setSubmitting(true);
    try {
      const r = await apiFetch<any>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          phone: cleanPhone,
          code: cleanCode,
          new_password: newPassword,
        }),
      });
      setSuccess(r.message || 'Password berhasil direset.');
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (e: any) {
      setError(e.message || 'Gagal mereset password. Periksa kode OTP Anda.');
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
              <h1 className="text-2xl font-bold tracking-tight text-white">Reset Password</h1>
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

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                Nomor HP
              </span>
              <div className="relative">
                <Phone size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                <input
                  className={inputCls}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                Kode OTP (6 digit) <span className="text-orange-600">*</span>
              </span>
              <div className="relative">
                <ShieldCheck size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                <input
                  className={inputCls}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Masukkan 6 digit OTP"
                  maxLength={6}
                  style={{ letterSpacing: '0.3em', fontFamily: 'monospace', fontSize: '16px' }}
                />
              </div>
              <p className="mt-1 text-xs text-[#A8A29E]">OTP expire dalam 5 menit. 1x pakai.</p>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                Password Baru <span className="text-orange-600">*</span>
              </span>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`${inputCls} pl-10 pr-10`}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A29E] hover:text-[#B45309]"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                Konfirmasi Password Baru <span className="text-orange-600">*</span>
              </span>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className={inputCls}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                />
              </div>
            </label>

            <Button
              className="h-12 w-full rounded-lg bg-blue-600 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)] transition hover:bg-blue-500 active:bg-blue-700"
              onClick={submit}
              disabled={submitting}
            >
              {submitting ? (<><Loader2 size={16} className="mr-2 animate-spin" />Mereset…</>) : 'Reset Password'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}