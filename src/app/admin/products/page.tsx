'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, Plus, RefreshCw, Pencil, Trash2, Power, PackageX } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { adminApi, rupiah, type AdminProduct, type AdminCategory, type AdminBrand } from '@/lib/admin-api';
import { Modal, Confirm, Empty, Skeleton, Pager, useToast, Field } from '@/components/admin/ui';

const PAGE_SIZE = 10;
const emptyForm = { name: '', sku: '', price: '', weight: '', category_id: '', brand_id: '', is_active: true };

export default function AdminProducts() {
  const { user } = useAuth();
  const { push } = useToast();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [brand, setBrand] = useState('all');
  const [active, setActive] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null);

  const load = () => {
    const token = getToken(); if (!token) return;
    setLoading(true); setError('');
    Promise.all([adminApi.products(token), adminApi.categories(token), adminApi.brands(token)])
      .then(([p, c, b]) => { setProducts(p); setCategories(c); setBrands(b); })
      .catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => {
    if (user?.role !== 'admin') return;
    load();
    if (new URLSearchParams(window.location.search).get('new') === '1') { setEditing(null); setForm({ ...emptyForm }); setFormOpen(true); }
  }, [user]);

  const filtered = useMemo(() => {
    let list = products.filter((p) => !p.deleted_at);
    if (cat !== 'all') list = list.filter((p) => p.category_id === cat || p.categories?.id === cat);
    if (brand !== 'all') list = list.filter((p) => p.brand_id === brand || p.brands?.id === brand);
    if (active !== 'all') list = list.filter((p) => p.is_active === (active === 'active'));
    if (q.trim()) { const s = q.trim().toLowerCase(); list = list.filter((p) => p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s)); }
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'high') list.sort((a, b) => b.price - a.price);
    if (sort === 'low') list.sort((a, b) => a.price - b.price);
    if (sort === 'weight') list.sort((a, b) => b.weight - a.weight);
    return list;
  }, [products, q, cat, brand, active, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [q, cat, brand, active, sort]);

  const openCreate = () => { setEditing(null); setForm({ ...emptyForm }); setFormOpen(true); };
  const openEdit = (p: AdminProduct) => {
    setEditing(p);
    setForm({ name: p.name, sku: p.sku, price: String(p.price), weight: String(p.weight), category_id: p.category_id ?? p.categories?.id ?? '', brand_id: p.brand_id ?? p.brands?.id ?? '', is_active: p.is_active });
    setFormOpen(true);
  };

  const submit = async () => {
    const token = getToken(); if (!token) return;
    if (!form.name.trim() || !form.sku.trim() || !form.price || Number(form.price) <= 0) {
      push({ kind: 'error', title: 'Form belum lengkap', desc: 'Nama, SKU, dan harga > 0 wajib diisi.' }); return;
    }
    setBusy(true);
    const payload = {
      name: form.name.trim(), sku: form.sku.trim(), price: Number(form.price), weight: Number(form.weight || 0),
      category_id: form.category_id || undefined, brand_id: form.brand_id || undefined, is_active: form.is_active,
    };
    try {
      if (editing) {
        await adminApi.updateProduct(token, editing.id, payload);
        push({ kind: 'success', title: 'Produk diperbarui', desc: Number(form.price) !== editing.price ? 'Perubahan harga tercatat di price history.' : undefined });
      } else {
        await adminApi.createProduct(token, payload);
        push({ kind: 'success', title: 'Produk dibuat', desc: form.name });
      }
      setFormOpen(false); load();
    } catch (e: any) { push({ kind: 'error', title: 'Gagal menyimpan', desc: e.message }); }
    finally { setBusy(false); }
  };

  const toggleActive = async (p: AdminProduct) => {
    const token = getToken(); if (!token) return;
    const next = !p.is_active;
    setProducts((s) => s.map((x) => (x.id === p.id ? { ...x, is_active: next } : x)));
    try {
      await adminApi.updateProduct(token, p.id, { is_active: next });
      push({
        kind: 'success', title: `${p.name} ${next ? 'diaktifkan' : 'dinonaktifkan'}`,
        action: { label: 'Undo', onClick: () => toggleActive({ ...p, is_active: next }) },
      });
    } catch (e: any) {
      setProducts((s) => s.map((x) => (x.id === p.id ? { ...x, is_active: p.is_active } : x)));
      push({ kind: 'error', title: 'Gagal mengubah status', desc: e.message });
    }
  };

  const bulkActive = async (value: boolean) => {
    const token = getToken(); if (!token) return;
    const ids = [...selected];
    setProducts((s) => s.map((x) => (ids.includes(x.id) ? { ...x, is_active: value } : x)));
    const results = await Promise.allSettled(ids.map((id) => adminApi.updateProduct(token, id, { is_active: value })));
    const ok = results.filter((r) => r.status === 'fulfilled').length;
    setSelected(new Set()); load();
    push({ kind: ok ? 'success' : 'error', title: `${ok}/${ids.length} produk ${value ? 'diaktifkan' : 'dinonaktifkan'}` });
  };

  const doDelete = async () => {
    const token = getToken(); if (!token || !toDelete) return;
    setBusy(true);
    const victim = toDelete;
    setProducts((s) => s.filter((x) => x.id !== victim.id));
    try {
      await adminApi.deleteProduct(token, victim.id);
      push({ kind: 'success', title: 'Produk dihapus (soft delete)', desc: 'Data order lama tetap aman.' });
    } catch (e: any) {
      setProducts((s) => [...s, victim]);
      push({ kind: 'error', title: 'Gagal menghapus', desc: e.message });
    } finally { setBusy(false); setToDelete(null); }
  };

  if (user?.role !== 'admin') return null;

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4 flex-wrap fade-up">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] mb-1" style={{ color: 'var(--amber)' }}>KATALOG</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Produk</h1>
        </div>
        <div className="flex gap-2">
          <button className="a-btn a-btn-sm" onClick={load}><RefreshCw size={14} /> Refresh</button>
          <button className="a-btn a-btn-primary a-btn-sm" onClick={openCreate}><Plus size={15} /> Produk Baru</button>
        </div>
      </div>

      <div className="a-card p-4 flex gap-2 flex-wrap fade-up" style={{ animationDelay: '60ms' }}>
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
          <input className="a-input pl-9" placeholder="Cari nama / SKU…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="a-select w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori"><option value="all">Semua kategori</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className="a-select w-auto" value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Brand"><option value="all">Semua brand</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <select className="a-select w-auto" value={active} onChange={(e) => setActive(e.target.value)} aria-label="Status aktif"><option value="all">Semua status</option><option value="active">Aktif</option><option value="inactive">Nonaktif</option></select>
        <select className="a-select w-auto" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan"><option value="name">Nama A-Z</option><option value="high">Harga tertinggi</option><option value="low">Harga terendah</option><option value="weight">Berat terberat</option></select>
      </div>

      {error && <div className="a-card p-4 text-sm flex justify-between items-center" style={{ borderColor: 'var(--red)', color: 'var(--red)' }}>{error}<button className="a-btn a-btn-sm" onClick={load}>Coba lagi</button></div>}

      <div className="a-card overflow-hidden fade-up" style={{ animationDelay: '120ms' }}>
        {loading ? <div className="p-5 space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} h={44} />)}</div>
          : filtered.length === 0 ? <Empty text="Tidak ada produk yang cocok." icon={<PackageX size={40} />} />
          : (
            <div className="overflow-x-auto">
              <table className="a-table">
                <thead><tr>
                  <th className="w-10"><input type="checkbox" checked={pageItems.length > 0 && pageItems.every((p) => selected.has(p.id))} onChange={() => setSelected((s) => { const n = new Set(s); const all = pageItems.every((p) => n.has(p.id)); pageItems.forEach((p) => (all ? n.delete(p.id) : n.add(p.id))); return n; })} aria-label="Pilih semua" /></th>
                  <th>Produk</th><th>SKU</th><th>Kategori</th><th>Brand</th><th>Harga</th><th>Berat</th><th>Aktif</th><th></th>
                </tr></thead>
                <tbody>
                  {pageItems.map((p) => (
                    <tr key={p.id} onClick={() => openEdit(p)}>
                      <td onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selected.has(p.id)} onChange={() => setSelected((s) => { const n = new Set(s); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })} aria-label={`Pilih ${p.name}`} /></td>
                      <td className="font-medium max-w-[220px] truncate">{p.name}</td>
                      <td className="mono text-xs" style={{ color: 'var(--muted)' }}>{p.sku}</td>
                      <td className="text-sm">{p.categories?.name ?? '—'}</td>
                      <td className="text-sm">{p.brands?.name ?? '—'}</td>
                      <td className="mono font-bold">{rupiah(p.price)}</td>
                      <td className="mono text-sm" style={{ color: 'var(--muted)' }}>{p.weight}g</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button className={`a-chip ${p.is_active ? 'a-chip-on' : ''}`} onClick={() => toggleActive(p)} aria-label={`Toggle aktif ${p.name}`}>
                          <Power size={12} /> {p.is_active ? 'Aktif' : 'Off'}
                        </button>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="flex gap-1">
                          <button className="a-btn a-btn-ghost a-btn-sm" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><Pencil size={14} /></button>
                          <button className="a-btn a-btn-ghost a-btn-sm" style={{ color: 'var(--red)' }} onClick={() => setToDelete(p)} aria-label={`Hapus ${p.name}`}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        <div className="px-4 pb-4"><Pager page={page} pages={pages} onPage={setPage} /></div>
      </div>

      {selected.size > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[75] a-card px-4 py-3 flex items-center gap-3 toast-in" style={{ borderColor: 'var(--amber)' }}>
          <span className="text-sm font-bold mono">{selected.size} dipilih</span>
          <button className="a-btn a-btn-primary a-btn-sm" onClick={() => bulkActive(true)}>Aktifkan</button>
          <button className="a-btn a-btn-sm" onClick={() => bulkActive(false)}>Nonaktifkan</button>
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit: ${editing.name}` : 'Produk Baru'} wide>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Field label="Nama produk"><input className="a-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="mis. Busi Iridium NGK" /></Field></div>
          <Field label="SKU"><input className="a-input mono" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="BKR6EIX-11" /></Field>
          <Field label="Harga (Rp)" hint={editing ? 'Perubahan harga otomatis masuk price history.' : undefined}><input className="a-input mono" type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
          <Field label="Berat (gram)"><input className="a-input mono" type="number" min={0} value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /></Field>
          <Field label="Kategori"><select className="a-select" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}><option value="">— pilih —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Brand"><select className="a-select" value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value })}><option value="">— pilih —</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Tampilkan di katalog customer (aktif)
          </label>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button className="a-btn" onClick={() => setFormOpen(false)}>Batal</button>
          <button className="a-btn a-btn-primary" disabled={busy} onClick={submit}>{busy ? 'Menyimpan…' : editing ? 'Simpan Perubahan' : 'Buat Produk'}</button>
        </div>
      </Modal>

      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} busy={busy} title="Hapus produk?" desc={`"${toDelete?.name ?? ''}" akan di-soft-delete: hilang dari katalog, tetapi riwayat order lama tetap utuh.`} onConfirm={doDelete} />
    </div>
  );
}