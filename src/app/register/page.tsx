'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, MapPin, Phone, UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';

const inputCls =
  'h-11 w-full rounded-lg border border-[#D8CFC2] bg-white pl-10 pr-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40';
const selectCls =
  'h-11 w-full rounded-lg border border-[#D8CFC2] bg-white px-3 text-sm text-[#1C1917] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40 disabled:cursor-not-allowed disabled:bg-[#F1ECE4] disabled:text-[#A8A29E]';

function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#57534E]">
      {text} {required && <span className="text-orange-600">*</span>}
    </span>
  );
}

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [email, setEmail] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [addressLine, setAddressLine] = useState('');
  const [provinceId, setProvinceId] = useState('');
  const [cityId, setCityId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [provinces, setProvinces] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<any>('/api/regions/provinces')
      .then((r) => setProvinces(r.provinces ?? r ?? []))
      .catch(() => setProvinces([]));
  }, []);

  useEffect(() => {
    if (!provinceId) { setCities([]); return; }
    apiFetch<any>(`/api/regions/cities?province_id=${provinceId}`)
      .then((r) => setCities(r.cities ?? r ?? []))
      .catch(() => setCities([]));
  }, [provinceId]);

  useEffect(() => {
    if (!cityId) { setDistricts([]); return; }
    apiFetch<any>(`/api/regions/districts?city_id=${cityId}`)
      .then((r) => setDistricts(r.districts ?? r ?? []))
      .catch(() => setDistricts([]));
  }, [cityId]);

  const mismatch = confirm.length > 0 && password !== confirm;
  const provinceName = provinces.find((p) => p.id === provinceId)?.name ?? '';
  const cityName = cities.find((c) => c.id === cityId)?.name ?? '';
  const districtName = districts.find((d) => d.id === districtId)?.name ?? '';

  const submit = async () => {
    setError('');
    if (!fullName.trim() || !phone.trim() || !password || !confirm) {
      setError('Lengkapi semua kolom wajib bertanda *.');
      return;
    }
    if (password.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }
    if (password !== confirm) {
      setError('Konfirmasi password tidak sama dengan password.');
      return;
    }
    if (!addressLine.trim() || !cityName || !postalCode.trim()) {
      setError('Lengkapi alamat utama (alamat, kota, kode pos).');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch<any>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim(),
          password,
          email: email.trim() || undefined,
          address: addressLine.trim(),
          city: cityName,
          province: provinceName || undefined,
          district: districtName || undefined,
          postal_code: postalCode.trim() || undefined,
          province_id: provinceId || undefined,
          city_id: cityId || undefined,
          district_id: districtId || undefined,
        }),
      });
      router.push('/login');
    } catch (e: any) {
      setError(e.message || 'Gagal mendaftar. Coba lagi.');
      setSubmitting(false);
    }
  };

  return (
    <div className="sp-ambient min-h-screen py-10">
      <div className="container mx-auto max-w-2xl px-4">
        <Link href="/" className="mb-5 inline-flex items-center gap-1.5 text-sm text-[#57534E] transition hover:text-[#B45309]">
          <ArrowLeft size={14} /> Kembali ke beranda
        </Link>

        <div className="overflow-hidden rounded-2xl border border-[#E7E0D6] bg-[#FFFDFA] shadow-[0_24px_60px_-30px_rgba(13,43,78,0.45)]">
          <div className="bg-gradient-to-r from-[#081C33] via-[#0D2B4E] to-[#123A66] px-8 py-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-orange-700 to-amber-700 text-lg font-bold text-white shadow-[0_0_14px_rgba(194,65,12,0.6)]">
                S
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">Daftar Akun Baru</h1>
                <p className="mt-0.5 text-xs text-slate-300">Bergabung dengan SparepartKu — belanja sparepart lebih cepat.</p>
              </div>
            </div>
            <div className="mt-4 h-[2px] w-full bg-gradient-to-r from-orange-600 via-amber-400 to-orange-700" />
          </div>

          <div className="space-y-5 px-8 py-8">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <Label text="Nama Lengkap" required />
                <div className="relative">
                  <UserRound size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                  <input className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="mis. Siti Aminah" />
                </div>
              </label>
              <label className="block">
                <Label text="Nomor HP" required />
                <div className="relative">
                  <Phone size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                  <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08xxxxxxxxxx" inputMode="numeric" />
                </div>
              </label>
              <label className="block">
                <Label text="Password" required />
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    className={`${inputCls} pr-10`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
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
              <label className="block">
                <Label text="Konfirmasi Password" required />
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    className={`${inputCls} pr-10 ${mismatch ? 'border-red-400 focus:border-red-500 focus:ring-red-300/40' : ''}`}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Ulangi password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Sembunyikan konfirmasi' : 'Lihat konfirmasi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A29E] transition hover:text-[#B45309]"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {mismatch && <span className="mt-1 block text-xs text-red-600">Password tidak sama.</span>}
              </label>
              <label className="block md:col-span-2">
                <Label text="Email (opsional)" />
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]" />
                  <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" type="email" />
                </div>
              </label>
            </div>

            <fieldset className="rounded-xl border border-[#E7E0D6] bg-[#F6F3EE]/70 p-5">
              <legend className="flex items-center gap-1.5 px-1 text-sm font-bold text-[#0D2B4E]">
                <MapPin size={15} className="text-[#B45309]" /> Alamat Utama
              </legend>

              <div className="space-y-4">
                <label className="block">
                  <Label text="Alamat Lengkap" required />
                  <input
                    className="h-11 w-full rounded-lg border border-[#D8CFC2] bg-white px-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="Jalan, nomor rumah, RT/RW"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <label className="block">
                    <Label text="Provinsi" required />
                    <select
                      className={selectCls}
                      value={provinceId}
                      onChange={(e) => { setProvinceId(e.target.value); setCityId(''); setDistrictId(''); }}
                    >
                      <option value="">Pilih provinsi</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <Label text="Kota / Kabupaten" required />
                    <select
                      className={selectCls}
                      value={cityId}
                      disabled={!provinceId}
                      onChange={(e) => { setCityId(e.target.value); setDistrictId(''); }}
                    >
                      <option value="">{provinceId ? 'Pilih kota' : 'Pilih provinsi dulu'}</option>
                      {cities.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <Label text="Kecamatan" />
                    <select
                      className={selectCls}
                      value={districtId}
                      disabled={!cityId}
                      onChange={(e) => setDistrictId(e.target.value)}
                    >
                      <option value="">{cityId ? 'Pilih kecamatan' : 'Pilih kota dulu'}</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block md:max-w-[220px]">
                  <Label text="Kode Pos" required />
                  <input
                    className="h-11 w-full rounded-lg border border-[#D8CFC2] bg-white px-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="mis. 12190"
                    inputMode="numeric"
                  />
                </label>
              </div>
            </fieldset>

            <Button
              className="h-12 w-full rounded-lg bg-blue-600 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)] transition hover:bg-blue-500 active:bg-blue-700"
              onClick={submit}
              disabled={submitting}
            >
              {submitting ? (<><Loader2 size={16} className="mr-2 animate-spin" />Mendaftarkan…</>) : 'Daftar'}
            </Button>

            <p className="text-center text-sm text-[#57534E]">
              Sudah punya akun?{' '}
              <Link href="/login" className="font-semibold text-blue-600 hover:underline">Masuk di sini</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}