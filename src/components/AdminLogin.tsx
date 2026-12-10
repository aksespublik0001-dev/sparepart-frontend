'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthContext';
import { login } from '@/lib/api';

export default function AdminLogin() {
  const { user, loading, login: authLogin, logout } = useAuth();
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user?.role === 'admin') router.replace('/admin');
  }, [loading, user, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await login(phone.trim(), password);
      if (data.user.role !== 'admin') {
        logout();
        setError('Akun ini bukan akun admin.');
        return;
      }
      authLogin(data.token, {
        id: data.user.id,
        full_name: data.user.full_name,
        phone: data.user.phone,
        role: data.user.role,
      });
      router.replace('/admin');
    } catch (err: any) {
      setError(err.message || 'Login gagal');
    } finally {
      setBusy(false);
    }
  };

  const input: React.CSSProperties = {
    width: '100%', background: '#3a3a3a', border: '1px solid #6b6b6b', color: '#ececec',
    borderRadius: 6, padding: '9px 10px', fontSize: 14, boxSizing: 'border-box',
  };

  return (
    <div style={{ minHeight: '100vh', background: '#2b2b2b', color: '#ececec', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: 360, background: '#313131', border: '1px solid #6b6b6b', borderRadius: 8, padding: 28, boxShadow: '0 20px 50px rgba(0,0,0,.45)' }}>
        <p style={{ fontSize: 16, fontWeight: 800, letterSpacing: '.06em', marginBottom: 2 }}>SPAREPARTKU · ADMIN</p>
        <p style={{ fontSize: 11, color: '#b5b5b5', letterSpacing: '.14em', marginBottom: 22 }}>LOGIN ADMIN</p>

        {error && (
          <div style={{ background: 'rgba(248,81,73,.15)', border: '1px solid #f85149', color: '#f85149', borderRadius: 6, padding: '8px 10px', fontSize: 13, marginBottom: 14 }}>
            {error}
          </div>
        )}

        <label style={{ display: 'block', fontSize: 12, color: '#b5b5b5', marginBottom: 4 }}>Nomor HP</label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="numeric" autoComplete="tel" required style={{ ...input, marginBottom: 14 }} />

        <label style={{ display: 'block', fontSize: 12, color: '#b5b5b5', marginBottom: 4 }}>Password</label>
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" required style={{ ...input, marginBottom: 20 }} />

        <button type="submit" disabled={busy} style={{ width: '100%', background: '#58a6ff', border: '1px solid #58a6ff', color: '#fff', borderRadius: 6, padding: '10px 14px', fontSize: 14, fontWeight: 700, cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1 }}>
          {busy ? 'Memproses…' : 'Masuk'}
        </button>

        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 12 }}>
          <Link href="/" style={{ color: '#b5b5b5', textDecoration: 'none' }}>← Kembali ke toko</Link>
        </p>
      </form>
    </div>
  );
}