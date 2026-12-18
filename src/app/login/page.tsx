'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/AuthContext';
import { getStoreSettings } from '@/lib/storeSettings';

const inputCls =
  'h-11 w-full rounded-lg border border-[#D8CFC2] bg-white pl-10 pr-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [storeName, setStoreName] = useState('Seagull Autopart');
  const [logoUrl, setLogoUrl] = useState('');

  useEffect(() => {
    getStoreSettings().then((s) => {
      setStoreName(s.store_name || 'Seagull Autopart');
      setLogoUrl(s.logo_url);
    });
  }, []);

  const isEmail = identifier.includes('@');

  // Baca returnUrl dari URL (untuk redirect setelah login)
  const returnUrl = searchParams.get('returnUrl');

  // Validasi: hanya izinkan path internal (mulai dengan /)
  const isValidReturnUrl = returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//');

  const submit = async () => {
    setError('');
    const id = identifier.trim();
    if (!id || !password) {
      setError('Nomor HP/email dan password wajib diisi.');
      return;
    }
    if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) {
      setError('Format email tidak valid.');
      return;
    }
    if (!isEmail && !/^\d{9,15}$/.test(id)) {
      setError('Nomor HP tidak valid (9–15 digit).');
      return;
    }
    setSubmitting(true);
    try {
      const r = await apiFetch<any>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(
          isEmail
            ? { email: id, password }
            : { phone: id, password }
        ),
      });
      login(r.token, r.user);
      // Redirect ke returnUrl jika valid, atau default ke / atau /admin
      const target = isValidReturnUrl ? returnUrl : (r.user?.role === 'admin' ? '/admin' : '/');
      router.push(target);
    } catch (e: any) {
      setError(e.message || 'Gagal masuk. Periksa kembali kredensial Anda.');
      setSubmitting(false);
    }
  };

  return (
    <div className="sp-ambient flex min-h-screen items-center justify-center py-10">
      <div className="w-full max-w-md px-4">
        <Link href="/" className="mb-5 inline-flex items-center gap-1.5 text-sm text-[#57534E] transition hover:text-[#B45309]">
          <ArrowLeft size={14} /> Kembali ke beranda
        </Link>

        <div className="overflow-hidden rounded-2xl border border-[#E7E0D6] bg-[#FFFDFA] shadow-[0_24px_60px_-30px_rgba(13,43,78,0.45)]">
          <div className="bg-gradient-to-r from-[#081C33] via-[#0D2B4E] to-[#123A66] px-8 py-7">
            <div className="flex flex-col items-center gap-3 text-center">
              {logoUrl ? (
                <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 p-2 shadow-[0_0_16px_rgba(245,158,11,0.5)]">
                  <img src={logoUrl} alt={storeName} className="h-full w-full object-contain" />
                </div>
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-gradient-to-br from-orange-700 to-amber-700 text-4xl font-bold text-white shadow-[0_0_14px_rgba(194,65,12,0.6)]">
                  {storeName.charAt(0)}
                </div>
              )}
              <h1 className="text-2xl font-bold tracking-tight text-white">{storeName}</h1>
            </div>
            <div className="mt-5 h-[2px] w-full bg-gradient-to-r from-orange-600 via-amber-400 to-orange-700" />
          </div>

          <div className="space-y-5 px-8 py-8">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                Nomor HP atau Email <span className="text-orange-600">*</span>
              </span>
              <div className="relative">
                {isEmail ? (
                  <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                ) : (
                  <Phone size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                )}
                <input
                  className={inputCls}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="08xxxxxxxxxx atau nama@email.com"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                Password <span className="text-orange-600">*</span>
              </span>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`${inputCls} pr-10`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A29E] transition hover:text-[#B45309]"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <Button
              className="h-12 w-full rounded-lg bg-blue-600 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)] transition hover:bg-blue-500 active:bg-blue-700"
              onClick={submit}
              disabled={submitting}
            >
              {submitting ? (<><Loader2 size={16} className="mr-2 animate-spin" />Memproses…</>) : 'Masuk'}
            </Button>

            {/* LINK LUPA PASSWORD */}
            <div className="text-center">
              <Link href="/login/forgot" className="text-sm font-medium text-blue-600 hover:underline">
                Lupa password?
              </Link>
            </div>

            <p className="text-center text-sm text-[#57534E]">
              Belum punya akun?{' '}
              <Link href="/register" className="font-semibold text-blue-600 hover:underline">Daftar di sini</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}