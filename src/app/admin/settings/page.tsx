'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Save, Store, Loader2, Upload, X } from 'lucide-react';
import { getToken } from '@/lib/auth';
import { apiFetch, API_BASE } from '@/lib/api';

const css = `
.mp{--bg:#2b2b2b;--p1:#313131;--p2:#3a3a3a;--p3:#434343;--ln:#6b6b6b;--tx:#ececec;--mu:#b5b5b5;--blue:#58a6ff;--green:#3fb950;--red:#f85149;--violet:#bc8cff;min-height:100vh;background:var(--bg);color:var(--tx);font-size:14px}
.mp *{box-sizing:border-box}
.mp ::-webkit-scrollbar{width:10px;height:10px}
.mp ::-webkit-scrollbar-track{background:var(--p1)}
.mp ::-webkit-scrollbar-thumb{background:#5a5a5a;border-radius:6px;border:2px solid var(--p1)}
.mp *{scrollbar-width:thin;scrollbar-color:#5a5a5a var(--p1)}
.mp-top{display:flex;align-items:center;justify-content:space-between;padding:10px 18px;background:#262626;border-bottom:1px solid var(--ln);position:sticky;top:0;z-index:40}
.mp-brand{font-size:16px;font-weight:800;letter-spacing:.06em}
.mp-body{max-width:1180px;margin:0 auto;padding:16px}
.mp-title{font-size:19px;font-weight:700;margin-bottom:2px;display:flex;align-items:center;gap:10px}
.mp-sub{font-size:12.5px;color:var(--mu);margin-bottom:16px}
.mp-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start}
.mp-col{display:flex;flex-direction:column;gap:14px}
.mp-card{background:var(--p1);border:1px solid var(--ln);border-radius:8px;padding:16px}
.mp-sect{font-size:11px;font-weight:800;letter-spacing:.08em;color:var(--mu);margin-bottom:10px;text-transform:uppercase}
.mp-field{margin-bottom:12px}
.mp-field:last-child{margin-bottom:0}
.mp-lbl{font-size:12px;color:var(--mu);margin-bottom:4px;display:block}
.mp-in{background:var(--p2);border:1px solid var(--ln);color:var(--tx);border-radius:6px;padding:7px 10px;font-size:13px;width:100%}
.mp-in:focus{border-color:var(--blue);outline:none}
.mp-in::placeholder{color:var(--mu);opacity:.6}
textarea.mp-in{resize:vertical;min-height:64px}
.mp-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mp-bar{display:flex;gap:10px;justify-content:flex-end;margin-top:14px}
.mp-btn{border-radius:6px;padding:8px 16px;font-size:13px;font-weight:600;cursor:pointer;border:1px solid var(--ln);background:var(--p2);color:var(--tx);display:inline-flex;align-items:center;gap:6px}
.mp-btn:hover{filter:brightness(1.15)}
.mp-btn.primary{background:var(--blue);border-color:var(--blue);color:#fff}
.mp-btn.primary:hover{filter:brightness(1.12)}
.mp-btn:disabled{opacity:.5;cursor:not-allowed}
.mp-toast{position:fixed;right:16px;bottom:16px;z-index:99;background:#1f1f1f;border:1px solid var(--ln);border-radius:8px;padding:10px 14px;font-size:13px;box-shadow:0 10px 30px rgba(0,0,0,.5);display:flex;gap:12px;align-items:center}
.mp-toast.ok{border-color:var(--green)}
.mp-toast.err{border-color:var(--red)}
.mp-ib{width:34px;height:32px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:var(--p2);cursor:pointer;border:1px solid var(--ln);color:var(--mu);text-decoration:none}
.mp-ib:hover{filter:brightness(1.25);color:var(--tx)}
.mp-logo-row{display:flex;gap:12px;align-items:center}
.mp-logo-prev{width:80px;height:80px;border-radius:8px;border:1px solid var(--ln);background:var(--p3);object-fit:contain;flex-shrink:0}
.mp-logo-box{width:80px;height:80px;border-radius:8px;border:1px dashed var(--ln);background:var(--p2);display:flex;align-items:center;justify-content:center;color:var(--mu);font-size:11px;flex-shrink:0;text-align:center;flex-direction:column;gap:4px}
.mp-logo-actions{display:flex;gap:6px;margin-top:8px}
@media(max-width:900px){.mp-grid{grid-template-columns:1fr}}
`;

interface StoreSettings {
  id?: string;
  store_name: string;
  address: string;
  city: string;
  province: string;
  postal_code: string;
  phone: string;
  email: string;
  operating_hours: string;
  logo_url: string;
  description: string;
}

const emptySettings: StoreSettings = {
  store_name: 'SparepartKu',
  address: '', city: '', province: '', postal_code: '',
  phone: '', email: '', operating_hours: '', logo_url: '', description: '',
};

const norm = (s: any): StoreSettings => ({
  id: s?.id,
  store_name: s?.store_name ?? '',
  address: s?.address ?? '',
  city: s?.city ?? '',
  province: s?.province ?? '',
  postal_code: s?.postal_code ?? '',
  phone: s?.phone ?? '',
  email: s?.email ?? '',
  operating_hours: s?.operating_hours ?? '',
  logo_url: s?.logo_url ?? '',
  description: s?.description ?? '',
});

export default function SettingsPage() {
  const [form, setForm] = useState<StoreSettings>(emptySettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);

  const say = (msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind });
    setTimeout(() => setToast((t) => (t && t.msg === msg ? null : t)), 3500);
  };

  const token = typeof window !== 'undefined' ? getToken() : null;
  const H: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    apiFetch<any>('/api/store-settings', { headers: H })
      .then((r) => { const s = r?.store_settings; if (s) setForm(norm(s)); })
      .catch(() => say('Gagal memuat pengaturan toko', 'err'))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    if (!form.store_name.trim()) return say('Nama toko wajib diisi', 'err');
    if (!form.address.trim()) return say('Alamat wajib diisi', 'err');
    if (!form.city.trim()) return say('Kota wajib diisi', 'err');
    if (!form.province.trim()) return say('Provinsi wajib diisi', 'err');
    setSaving(true);
    try {
      await apiFetch('/api/store-settings', {
        method: 'PUT', headers: H,
        body: JSON.stringify({
          store_name: form.store_name.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          province: form.province.trim(),
          postal_code: form.postal_code.trim() || null,
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          operating_hours: form.operating_hours.trim() || null,
          logo_url: form.logo_url.trim() || null,
          description: form.description.trim() || null,
        }),
      });
      say('Pengaturan toko tersimpan', 'ok');
    } catch (e: any) {
      say(e.message || 'Gagal menyimpan', 'err');
    } finally {
      setSaving(false);
    }
  };

  const update = (key: keyof StoreSettings, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      say('Hanya JPG, PNG, WEBP yang diperbolehkan', 'err');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      say('Ukuran maks 5MB', 'err');
      e.target.value = '';
      return;
    }
    setUploading(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await fetch(`${API_BASE}/api/admin/store-settings/logo`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal upload');
      setForm((f) => ({ ...f, logo_url: data.image_url }));
      say('Logo berhasil diunggah', 'ok');
    } catch (e: any) {
      say(e.message || 'Gagal upload logo', 'err');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleLogoDelete = async () => {
    setUploading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/store-settings/logo`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Gagal hapus logo');
      }
      setForm((f) => ({ ...f, logo_url: '' }));
      say('Logo dihapus', 'ok');
    } catch (e: any) {
      say(e.message || 'Gagal hapus logo', 'err');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="mp" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <style>{css}</style><p style={{ color: 'var(--mu)' }}>Memuat…</p>
      </div>
    );
  }

  return (
    <div className="mp">
      <style>{css}</style>
      <div className="mp-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/admin" className="mp-ib" title="Kembali"><ArrowLeft size={15} /></Link>
          <span className="mp-brand">SPAREPARTKU · PENGATURAN TOKO</span>
        </div>
        <Link href="/admin" className="mp-ib" title="Dashboard"><Store size={15} /></Link>
      </div>

      <div className="mp-body">
        <h1 className="mp-title"><Store size={20} style={{ color: 'var(--blue)' }} /> Pengaturan Toko</h1>
        <p className="mp-sub">Dipakai untuk invoice, halaman Tentang, footer, dan alamat retur customer.</p>

        <div className="mp-grid">
          {/* KOLOM KIRI */}
          <div className="mp-col">
            <div className="mp-card">
              <p className="mp-sect">Identitas Toko</p>
              <div className="mp-field">
                <span className="mp-lbl">Nama toko *</span>
                <input className="mp-in" value={form.store_name} onChange={(e) => update('store_name', e.target.value)} placeholder="SparepartKu" />
              </div>
              <div className="mp-field">
                <span className="mp-lbl">Deskripsi singkat</span>
                <textarea className="mp-in" rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Toko sparepart mobil & motor original terlengkap" />
              </div>
            </div>

            <div className="mp-card">
              <p className="mp-sect">Logo Toko</p>
              <div className="mp-logo-row">
                {form.logo_url
                  ? <img className="mp-logo-prev" src={form.logo_url} alt="Logo" />
                  : <div className="mp-logo-box"><Store size={20} /><span>Belum ada</span></div>}
                <div style={{ flex: 1 }}>
                  <div className="mp-logo-actions">
                    <label className="mp-btn" style={{ cursor: uploading ? 'not-allowed' : 'pointer', opacity: uploading ? 0.6 : 1 }}>
                      {uploading ? <><Loader2 size={14} className="animate-spin" /> Mengunggah…</> : <><Upload size={14} /> Pilih Gambar</>}
                      <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleLogoUpload} disabled={uploading} />
                    </label>
                    {form.logo_url && (
                      <button className="mp-btn" style={{ color: 'var(--red)' }} onClick={handleLogoDelete} disabled={uploading}>
                        <X size={14} /> Hapus
                      </button>
                    )}
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--mu)', marginTop: 6 }}>JPG, PNG, WEBP · Maks 5MB</p>
                </div>
              </div>
            </div>
          </div>

          {/* KOLOM KANAN */}
          <div className="mp-col">
            <div className="mp-card">
              <p className="mp-sect">Alamat (Retur & Invoice)</p>
              <div className="mp-field">
                <span className="mp-lbl">Alamat lengkap *</span>
                <input className="mp-in" value={form.address} onChange={(e) => update('address', e.target.value)} placeholder="Jl. Cideng Barat 1, No. 5" />
              </div>
              <div className="mp-grid2">
                <div className="mp-field">
                  <span className="mp-lbl">Kota *</span>
                  <input className="mp-in" value={form.city} onChange={(e) => update('city', e.target.value)} placeholder="Jakarta Pusat" />
                </div>
                <div className="mp-field">
                  <span className="mp-lbl">Provinsi *</span>
                  <input className="mp-in" value={form.province} onChange={(e) => update('province', e.target.value)} placeholder="DKI Jakarta" />
                </div>
              </div>
              <div className="mp-field">
                <span className="mp-lbl">Kode pos</span>
                <input className="mp-in" value={form.postal_code} onChange={(e) => update('postal_code', e.target.value)} placeholder="10150" />
              </div>
            </div>

            <div className="mp-card">
              <p className="mp-sect">Kontak</p>
              <div className="mp-grid2">
                <div className="mp-field">
                  <span className="mp-lbl">Nomor telepon</span>
                  <input className="mp-in" value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="081234567890" />
                </div>
                <div className="mp-field">
                  <span className="mp-lbl">Email</span>
                  <input className="mp-in" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="admin@sparepartku.com" />
                </div>
              </div>
              <div className="mp-field">
                <span className="mp-lbl">Jam operasional</span>
                <input className="mp-in" value={form.operating_hours} onChange={(e) => update('operating_hours', e.target.value)} placeholder="Senin-Sabtu 08:00-17:00" />
              </div>
            </div>
          </div>
        </div>

        <div className="mp-bar">
          <Link href="/admin" className="mp-btn">Batal</Link>
          <button className="mp-btn primary" disabled={saving} onClick={save}>
            {saving ? (<><Loader2 size={14} className="animate-spin" /> Menyimpan…</>) : (<><Save size={14} /> Simpan Pengaturan</>)}
          </button>
        </div>
      </div>

      {toast && <div className={`mp-toast ${toast.kind}`}>{toast.msg}</div>}
    </div>
  );
}