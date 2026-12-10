'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Pencil, Trash2, RefreshCw, Tags, Factory, Car, Truck, Globe } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { adminApi, rupiah, type AdminCategory, type AdminBrand, type AdminVehicle, type AdminCourier } from '@/lib/admin-api';
import { Modal, Confirm, Empty, Skeleton, useToast, Field } from '@/components/admin/ui';

type Tab = 'categories' | 'brands' | 'vehicles' | 'couriers';
const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: 'categories', label: 'Kategori', icon: Tags },
  { id: 'brands', label: 'Merk', icon: Factory },
  { id: 'vehicles', label: 'Kendaraan', icon: Car },
  { id: 'couriers', label: 'Ekspedisi', icon: Truck },
];

const emptyCourierRates: Array<{ province: string; price_per_kg: number; eta_days: number }> = [];

export default function AdminCatalog() {
  const { user } = useAuth();
  const { push } = useToast();
  const router = useRouter();
  const search = useSearchParams();
  const tabParam = search.get('tab');
  const tab: Tab = (['categories', 'brands', 'vehicles', 'couriers'].includes(tabParam ?? '') ? tabParam : 'categories') as Tab;

  const setTab = (t: Tab) => router.push(`/admin/catalog?tab=${t}`);

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [vehicles, setVehicles] = useState<AdminVehicle[]>([]);
  const [couriers, setCouriers] = useState<AdminCourier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // form fields
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [courierType, setCourierType] = useState('reguler');
  const [courierBasePrice, setCourierBasePrice] = useState('10000');
  const [courierRates, setCourierRates] = useState<Array<{ province: string; price_per_kg: number; eta_days: number }>>(emptyCourierRates);
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);

  const load = () => {
    const token = getToken(); if (!token) return;
    setLoading(true); setError('');
    Promise.all([
      adminApi.categories(token),
      adminApi.brands(token),
      adminApi.vehicles(token),
      adminApi.couriers(token),
    ])
      .then(([c, b, v, k]) => { setCategories(c); setBrands(b); setVehicles(v); setCouriers(k); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);

  const openCreate = () => {
    setEditingId(null); setName(''); setDesc(''); setVehicleBrand('');
    setCourierType('reguler'); setCourierBasePrice('10000'); setCourierRates([]);
    setFormOpen(true);
  };
  const openEdit = (item: any) => {
    setEditingId(item.id);
    setName(item.name ?? '');
    setDesc(item.description ?? '');
    setVehicleBrand(item.brand_id ?? item.brands?.id ?? '');
    if (tab === 'couriers') {
      setCourierType(item.type ?? 'reguler');
      setCourierBasePrice(String(item.price_per_kg ?? 10000));
      setCourierRates(Array.isArray(item.rates) ? item.rates.map((r: any) => ({ province: r.province ?? '', price_per_kg: Number(r.price_per_kg ?? 0), eta_days: Number(r.eta_days ?? 0) })) : []);
    }
    setFormOpen(true);
  };

  const addRate = () => setCourierRates((s) => [...s, { province: '', price_per_kg: 0, eta_days: 0 }]);
  const updateRate = (i: number, field: 'province' | 'price_per_kg' | 'eta_days', value: string) => {
    setCourierRates((s) => s.map((r, idx) => idx === i
      ? { ...r, [field]: field === 'province' ? value : Number(value || 0) }
      : r));
  };
  const removeRate = (i: number) => setCourierRates((s) => s.filter((_, idx) => idx !== i));

  const submit = async () => {
    const token = getToken(); if (!token) return;
    if (!name.trim()) { push({ kind: 'error', title: 'Nama wajib diisi' }); return; }
    if (tab === 'vehicles' && !vehicleBrand) { push({ kind: 'error', title: 'Pilih merk kendaraan' }); return; }
    if (tab === 'couriers' && Number(courierBasePrice) <= 0) { push({ kind: 'error', title: 'Tarif dasar harus > 0' }); return; }

    setBusy(true);
    try {
      if (tab === 'categories') {
        const payload = { name: name.trim(), description: desc.trim() || undefined };
        editingId ? await adminApi.updateCategory(token, editingId, payload) : await adminApi.createCategory(token, payload);
      } else if (tab === 'brands') {
        const payload = { name: name.trim() };
        editingId ? await adminApi.updateBrand(token, editingId, payload) : await adminApi.createBrand(token, payload);
      } else if (tab === 'vehicles') {
        const payload = { name: name.trim(), brand_id: vehicleBrand };
        editingId ? await adminApi.updateVehicle(token, editingId, payload) : await adminApi.createVehicle(token, payload);
      } else {
        const payload = {
          name: name.trim(), type: courierType || 'reguler',
          price_per_kg: Number(courierBasePrice) || 10000,
          rates: courierRates.filter((r) => r.province.trim()).map((r) => ({
            province: r.province.trim(),
            price_per_kg: Number(r.price_per_kg) || 0,
            eta_days: Number(r.eta_days) || 0,
          })),
        };
        editingId ? await adminApi.updateCourier(token, editingId, payload) : await adminApi.createCourier(token, payload);
      }
      push({ kind: 'success', title: editingId ? 'Data diperbarui' : 'Data dibuat', desc: name });
      setFormOpen(false); load();
    } catch (e: any) { push({ kind: 'error', title: 'Gagal menyimpan', desc: e.message }); }
    finally { setBusy(false); }
  };

  const doDelete = async () => {
    const token = getToken(); if (!token || !toDelete) return;
    setBusy(true);
    try {
      if (tab === 'categories') await adminApi.deleteCategory(token, toDelete.id);
      else if (tab === 'brands') await adminApi.deleteBrand(token, toDelete.id);
      else if (tab === 'vehicles') await adminApi.deleteVehicle(token, toDelete.id);
      else await adminApi.deleteCourier(token, toDelete.id);
      push({ kind: 'success', title: 'Data dihapus', desc: toDelete.name });
      load();
    } catch (e: any) { push({ kind: 'error', title: 'Tidak bisa dihapus', desc: e.message }); }
    finally { setBusy(false); setToDelete(null); }
  };

  if (user?.role !== 'admin') return null;

  const headerLabel = TABS.find((t) => t.id === tab)?.label ?? 'Master Data';

  const renderTable = () => {
    if (loading) return <div className="p-5 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} h={42} />)}</div>;

    if (tab === 'categories') {
      if (categories.length === 0) return <Empty text="Belum ada kategori." />;
      return (
        <div className="overflow-x-auto">
          <table className="a-table">
            <thead><tr><th>Nama</th><th>Deskripsi</th><th>Produk</th><th></th></tr></thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} onClick={() => openEdit(c)}>
                  <td className="font-semibold">{c.name}</td>
                  <td className="text-sm max-w-[320px] truncate" style={{ color: 'var(--muted)' }}>{c.description ?? '—'}</td>
                  <td className="mono">{c._count?.products ?? 0}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1 justify-end">
                      <button className="a-btn a-btn-ghost a-btn-sm" onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`}><Pencil size={14} /></button>
                      <button className="a-btn a-btn-ghost a-btn-sm" style={{ color: 'var(--red)' }} onClick={() => setToDelete({ id: c.id, name: c.name })}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (tab === 'brands') {
      if (brands.length === 0) return <Empty text="Belum ada merk." />;
      return (
        <div className="overflow-x-auto">
          <table className="a-table">
            <thead><tr><th>Nama Merk</th><th>Produk</th><th></th></tr></thead>
            <tbody>
              {brands.map((b) => (
                <tr key={b.id} onClick={() => openEdit(b)}>
                  <td className="font-semibold">{b.name}</td>
                  <td className="mono">{b._count?.products ?? 0}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1 justify-end">
                      <button className="a-btn a-btn-ghost a-btn-sm" onClick={() => openEdit(b)}><Pencil size={14} /></button>
                      <button className="a-btn a-btn-ghost a-btn-sm" style={{ color: 'var(--red)' }} onClick={() => setToDelete({ id: b.id, name: b.name })}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (tab === 'vehicles') {
      if (vehicles.length === 0) return <Empty text="Belum ada kendaraan." />;
      return (
        <div className="overflow-x-auto">
          <table className="a-table">
            <thead><tr><th>Nama Kendaraan</th><th>Merk</th><th></th></tr></thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id} onClick={() => openEdit(v)}>
                  <td className="font-semibold">{v.name}</td>
                  <td className="text-sm" style={{ color: 'var(--muted)' }}>{v.brands?.name ?? '—'}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1 justify-end">
                      <button className="a-btn a-btn-ghost a-btn-sm" onClick={() => openEdit(v)}><Pencil size={14} /></button>
                      <button className="a-btn a-btn-ghost a-btn-sm" style={{ color: 'var(--red)' }} onClick={() => setToDelete({ id: v.id, name: v.name })}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    // couriers
    if (couriers.length === 0) return <Empty text="Belum ada ekspedisi. Tambah kurir untuk aktifkan ongkir otomatis." />;
    return (
      <div className="overflow-x-auto">
        <table className="a-table">
          <thead><tr><th>Nama</th><th>Tipe</th><th>Tarif dasar</th><th>Tarif wilayah</th><th></th></tr></thead>
          <tbody>
            {couriers.map((k) => {
              const rates = Array.isArray(k.rates) ? k.rates : [];
              return (
                <tr key={k.id} onClick={() => openEdit(k)}>
                  <td className="font-semibold">{k.name}</td>
                  <td className="text-xs uppercase tracking-wider" style={{ color: 'var(--muted)' }}>{k.type}</td>
                  <td className="mono">{rupiah(k.price_per_kg)}/kg</td>
                  <td>
                    {rates.length === 0 ? (
                      <span className="text-xs" style={{ color: 'var(--muted)' }}>Belum diatur</span>
                    ) : (
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {rates.slice(0, 3).map((r, i) => (
                          <span key={i} className="a-chip" style={{ padding: '2px 8px', fontSize: 11 }}>
                            {r.province}: <span className="mono ml-1">{rupiah(r.price_per_kg)}/kg</span>
                          </span>
                        ))}
                        {rates.length > 3 && <span className="text-xs" style={{ color: 'var(--muted)' }}>+{rates.length - 3} lainnya</span>}
                      </div>
                    )}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1 justify-end">
                      <button className="a-btn a-btn-ghost a-btn-sm" onClick={() => openEdit(k)}><Pencil size={14} /></button>
                      <button className="a-btn a-btn-ghost a-btn-sm" style={{ color: 'var(--red)' }} onClick={() => setToDelete({ id: k.id, name: k.name })}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4 flex-wrap fade-up">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] mb-1" style={{ color: 'var(--amber)' }}>MASTER DATA</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{headerLabel}</h1>
        </div>
        <div className="flex gap-2">
          <button className="a-btn a-btn-sm" onClick={load}><RefreshCw size={14} /> Refresh</button>
          <button className="a-btn a-btn-primary a-btn-sm" onClick={openCreate}><Plus size={15} /> Tambah {headerLabel}</button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap fade-up" style={{ animationDelay: '60ms' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          const n = t.id === 'categories' ? categories.length : t.id === 'brands' ? brands.length : t.id === 'vehicles' ? vehicles.length : couriers.length;
          return (
            <button key={t.id} className={`a-chip ${tab === t.id ? 'a-chip-on' : ''}`} onClick={() => setTab(t.id)}>
              <Icon size={13} /> {t.label} <span className="mono">{n}</span>
            </button>
          );
        })}
      </div>

      {error && <div className="a-card p-4 text-sm flex justify-between items-center" style={{ borderColor: 'var(--red)', color: 'var(--red)' }}>{error}<button className="a-btn a-btn-sm" onClick={load}>Coba lagi</button></div>}

      <div className="a-card overflow-hidden fade-up" style={{ animationDelay: '120ms' }}>
        {renderTable()}
      </div>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={`${editingId ? 'Edit' : 'Tambah'} ${headerLabel}`} wide={tab === 'couriers'}>
        <div className="space-y-4">
          <Field label="Nama">
            <input className="a-input" value={name} onChange={(e) => setName(e.target.value)} autoFocus
              placeholder={tab === 'vehicles' ? 'mis. Avanza 1.3 (2015-2021)' : tab === 'couriers' ? 'mis. JNE Reguler' : 'mis. Suspensi'} />
          </Field>

          {tab === 'categories' && (
            <Field label="Deskripsi (opsional)">
              <textarea className="a-textarea" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ringkasan isi kategori…" />
            </Field>
          )}

          {tab === 'vehicles' && (
            <Field label="Merk kendaraan">
              <select className="a-select" value={vehicleBrand} onChange={(e) => setVehicleBrand(e.target.value)}>
                <option value="">— pilih merk —</option>
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
          )}

          {tab === 'couriers' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Tipe layanan">
                  <input className="a-input" value={courierType} onChange={(e) => setCourierType(e.target.value)} placeholder="reguler / ekspres / kargo" />
                </Field>
                <Field label="Tarif dasar (Rp/kg)" hint="Dipakai kalau provinsi customer tidak ada di daftar tarif wilayah.">
                  <input className="a-input mono" type="number" min={0} value={courierBasePrice} onChange={(e) => setCourierBasePrice(e.target.value)} />
                </Field>
              </div>
              <div className="border-t pt-4" style={{ borderColor: 'var(--line)' }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Globe size={16} style={{ color: 'var(--blue)' }} />
                    <p className="font-semibold">Tarif per wilayah (opsional)</p>
                  </div>
                  <button className="a-btn a-btn-sm" onClick={addRate}>+ Tambah wilayah</button>
                </div>
                <p className="text-xs mb-3" style={{ color: 'var(--muted)' }}>
                  Saat checkout, sistem otomatis pilih tarif yang cocok dengan provinsi alamat customer.
                </p>
                {courierRates.length === 0 ? (
                  <p className="text-xs italic p-3 border border-dashed rounded-lg text-center" style={{ borderColor: 'var(--line2)', color: 'var(--muted)' }}>
                    Belum ada wilayah. Klik "+ Tambah wilayah" untuk menambah tarif khusus.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {courierRates.map((r, i) => (
                      <div key={i} className="grid grid-cols-[1fr_130px_90px_auto] gap-2 items-end">
                        <Field label={i === 0 ? 'Provinsi' : ''}>
                          <input className="a-input" value={r.province} onChange={(e) => updateRate(i, 'province', e.target.value)} placeholder="DKI Jakarta" />
                        </Field>
                        <Field label={i === 0 ? 'Tarif (Rp/kg)' : ''}>
                          <input className="a-input mono" type="number" value={r.price_per_kg} onChange={(e) => updateRate(i, 'price_per_kg', e.target.value)} />
                        </Field>
                        <Field label={i === 0 ? 'ETA hari' : ''}>
                          <input className="a-input mono" type="number" value={r.eta_days} onChange={(e) => updateRate(i, 'eta_days', e.target.value)} />
                        </Field>
                        <button className="a-btn a-btn-ghost a-btn-sm h-[38px]" onClick={() => removeRate(i)} aria-label="Hapus">
                          <Trash2 size={14} style={{ color: 'var(--red)' }} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button className="a-btn" onClick={() => setFormOpen(false)}>Batal</button>
          <button className="a-btn a-btn-primary" disabled={busy} onClick={submit}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </Modal>

      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} busy={busy}
        title={`Hapus ${headerLabel.toLowerCase()}?`}
        desc={`"${toDelete?.name ?? ''}" akan dihapus. Jika masih dipakai data lain, backend akan menolak.`}
        onConfirm={doDelete} />
    </div>
  );
}