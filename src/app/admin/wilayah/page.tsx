'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Truck, RefreshCw, MapPin, Landmark, Building2, Pencil, X, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { getToken } from '@/lib/auth';
import { apiFetch } from '@/lib/api';
import { Combobox, type ComboOption } from '@/components/ui/combobox';

const rupiah = (n: number) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const lbl = 'block text-[11px] font-bold tracking-wide text-gray-400 mb-1';

export default function WilayahPage() {
  const { user, loading } = useAuth();
  const token = typeof window !== 'undefined' ? getToken() : null;
  
  // ✅ FIX: Cast eksplisit supaya TypeScript Vercel strict mode terima
  const H: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const [tab, setTab] = useState<'prov' | 'kota' | 'kec' | 'kurir'>('prov');
  const [provinces, setProvinces] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [cityRates, setCityRates] = useState<any[]>([]);

  const [selProv, setSelProv] = useState('');
  const [selCity, setSelCity] = useState('');
  const [newName, setNewName] = useState('');
  const [rateCourier, setRateCourier] = useState('');
  const [ratePrice, setRatePrice] = useState('');
  const [rateEta, setRateEta] = useState('');
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<{ kind: 'prov' | 'kota' | 'kec'; id: string; name: string } | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const say = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };

  const loadProv = () => apiFetch<any>('/api/regions/provinces').then((r) => setProvinces(r.provinces)).catch(() => {});
  const loadCouriers = () => apiFetch<any>('/api/admin/couriers', { headers: H }).then((r) => setCouriers(r.couriers ?? r)).catch(() => {});
  const loadCities = (pid: string) => apiFetch<any>(`/api/regions/cities?province_id=${pid}`).then((r) => setCities(r.cities)).catch(() => {});
  const loadDistricts = (cid: string) => apiFetch<any>(`/api/regions/districts?city_id=${cid}`).then((r) => setDistricts(r.districts)).catch(() => {});
  const loadRates = (cid: string) => apiFetch<any>(`/api/regions/city-rates/${cid}`, { headers: H }).then((r) => setCityRates(r.rates)).catch(() => {});

  useEffect(() => { if (user?.role === 'admin') { loadProv(); loadCouriers(); } }, [user]);
  useEffect(() => { if (selProv) loadCities(selProv); else setCities([]); }, [selProv]);
  useEffect(() => { if (selCity) { loadDistricts(selCity); loadRates(selCity); } else { setDistricts([]); setCityRates([]); } setEditingRateId(null); }, [selCity]);

  if (loading || !user || user.role !== 'admin') {
    return <div className="min-h-screen bg-[#2b2b2b] text-gray-300 flex items-center justify-center">Memuat…</div>;
  }

  const add = async (kind: 'prov' | 'kota' | 'kec') => {
    if (!newName.trim()) return;
    setBusy(true);
    try {
      if (kind === 'prov') await apiFetch('/api/regions/provinces', { method: 'POST', headers: H, body: JSON.stringify({ name: newName.trim() }) });
      if (kind === 'kota') await apiFetch('/api/regions/cities', { method: 'POST', headers: H, body: JSON.stringify({ province_id: selProv, name: newName.trim() }) });
      if (kind === 'kec') await apiFetch('/api/regions/districts', { method: 'POST', headers: H, body: JSON.stringify({ city_id: selCity, name: newName.trim() }) });
      setNewName('');
      say('Tersimpan');
      if (kind === 'prov') loadProv();
      if (kind === 'kota') loadCities(selProv);
      if (kind === 'kec') loadDistricts(selCity);
    } catch (e: any) { say(e.message); }
    finally { setBusy(false); }
  };

  const askDel = (kind: 'prov' | 'kota' | 'kec', id: string, name: string) => setConfirmDel({ kind, id, name });

  const doDelete = async () => {
    if (!confirmDel) return;
    const { kind, id } = confirmDel;
    setBusy(true);
    try {
      await apiFetch(`/api/regions/${kind === 'prov' ? 'provinces' : kind === 'kota' ? 'cities' : 'districts'}/${id}`, { method: 'DELETE', headers: H });
      say('Dihapus');
      if (kind === 'prov') { loadProv(); setSelProv(''); setSelCity(''); }
      if (kind === 'kota') { loadCities(selProv); setSelCity(''); }
      if (kind === 'kec') loadDistricts(selCity);
    } catch (e: any) { say(e.message); }
    finally { setBusy(false); setConfirmDel(null); }
  };

  const resetRateForm = () => { setRateCourier(''); setRatePrice(''); setRateEta(''); setEditingRateId(null); };

  const startEdit = (rt: any) => {
    setRateCourier(rt.courier?.id ?? '');
    setRatePrice(String(rt.price_per_kg ?? ''));
    setRateEta(String(rt.eta_days ?? ''));
    setEditingRateId(rt.id);
  };

  const submitRate = async () => {
    if (!selCity || !rateCourier) return;
    setBusy(true);
    try {
      if (editingRateId) {
        await apiFetch(`/api/regions/city-rates/${editingRateId}`, { method: 'PUT', headers: H, body: JSON.stringify({ price_per_kg: Number(ratePrice) || 10000, eta_days: Number(rateEta) || 2 }) });
        say('Perubahan tarif disimpan');
      } else {
        await apiFetch('/api/regions/city-rates', { method: 'POST', headers: H, body: JSON.stringify({ city_id: selCity, courier_id: rateCourier, price_per_kg: Number(ratePrice) || 10000, eta_days: Number(rateEta) || 2 }) });
        say('Kurir ditetapkan untuk kota ini');
      }
      resetRateForm();
      loadRates(selCity);
    } catch (e: any) { say(e.message); }
    finally { setBusy(false); }
  };

  const toggleRate = async (id: string, active: boolean) => {
    await apiFetch(`/api/regions/city-rates/${id}`, { method: 'PUT', headers: H, body: JSON.stringify({ is_active: !active }) });
    loadRates(selCity);
  };
  const delRate = async (id: string) => {
    await apiFetch(`/api/regions/city-rates/${id}`, { method: 'DELETE', headers: H });
    if (editingRateId === id) resetRateForm();
    loadRates(selCity);
  };
  const migrate = async () => {
    setBusy(true);
    try {
      const r = await apiFetch<any>('/api/regions/migrate', { method: 'POST', headers: H });
      say(r.message);
      if (selCity) loadRates(selCity);
    } catch (e: any) { say(e.message); }
    finally { setBusy(false); }
  };

  const provOpts: ComboOption[] = provinces.map((p) => ({ value: p.id, label: p.name }));
  const cityOpts: ComboOption[] = cities.map((c) => ({ value: c.id, label: c.name }));
  const courierOpts: ComboOption[] = couriers.map((c) => ({ value: c.id, label: c.name }));

  const input = 'w-full rounded-md border border-[#6b6b6b] bg-[#3a3a3a] px-3 py-2 text-sm text-gray-100 focus:border-blue-400 focus:outline-none';
  const btn = 'rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50';
  const btnGray = 'rounded-md bg-[#434343] px-3 py-2 text-sm text-gray-200 hover:bg-[#4b4b4b]';
  const card = 'rounded-lg border border-[#6b6b6b] bg-[#313131] p-4';

  const delWarning = confirmDel?.kind === 'prov'
    ? 'Menghapus provinsi akan IKUT MENGHAPUS semua kota, kecamatan, dan tarif kurir di dalamnya (cascade). Alamat customer yang menunjuk wilayah ini akan kehilangan relasi wilayahnya.'
    : confirmDel?.kind === 'kota'
      ? 'Menghapus kota akan IKUT MENGHAPUS semua kecamatan dan tarif kurir kota ini (cascade). Alamat customer yang menunjuk kota ini akan kehilangan relasi wilayahnya.'
      : 'Menghapus kecamatan akan melepas relasi alamat customer yang menunjuk kecamatan ini.';

  return (
    <div className="min-h-screen bg-[#2b2b2b] text-gray-100">
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[#6b6b6b] bg-[#262626] px-5 py-3">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-gray-400 hover:text-white"><ArrowLeft size={18} /></Link>
          <span className="font-extrabold tracking-wide">MASTER WILAYAH & KURIR</span>
        </div>
        <button onClick={migrate} disabled={busy} className={btn}><RefreshCw size={14} className="inline mr-1" /> Migrasi Tarif Provinsi→Kota</button>
      </div>

      {msg && <div className="mx-5 mt-4 rounded-md border border-blue-400 bg-blue-500/10 px-4 py-2 text-sm text-blue-200">{msg}</div>}

      <div className="flex gap-2 px-5 pt-4">
        {([['prov', 'Provinsi', Landmark], ['kota', 'Kota', Building2], ['kec', 'Kecamatan', MapPin], ['kurir', 'Kurir per Kota', Truck]] as const).map(([k, label, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold ${tab === k ? 'bg-blue-600 text-white' : 'bg-[#3a3a3a] text-gray-300 hover:bg-[#434343]'}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <div className="p-5 space-y-4">
        {tab === 'prov' && (
          <div className={card}>
            <div className="flex gap-2 mb-4">
              <div className="flex-1">
                <span className={lbl}>NAMA PROVINSI</span>
                <input className={input} placeholder="mis. Kalimantan Timur" value={newName} onChange={(e) => setNewName(e.target.value)} />
              </div>
              <button className={btn} style={{ alignSelf: 'flex-end' }} disabled={busy} onClick={() => add('prov')}><Plus size={14} className="inline" /> Tambah</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {provinces.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-md border border-[#6b6b6b] bg-[#3a3a3a] px-3 py-2 text-sm">
                  <span>{p.name}</span>
                  <button onClick={() => askDel('prov', p.id, p.name)} className="text-gray-400 hover:text-red-400" title="Hapus"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'kota' && (
          <div className={card}>
            <div className="mb-4 max-w-sm">
              <span className={lbl}>PROVINSI</span>
              <Combobox options={provOpts} value={selProv} onChange={setSelProv} placeholder="Pilih provinsi" />
            </div>
            {selProv && (
              <>
                <div className="flex gap-2 mb-4">
                  <div className="flex-1">
                    <span className={lbl}>NAMA KOTA / KABUPATEN</span>
                    <input className={input} placeholder="mis. Balikpapan" value={newName} onChange={(e) => setNewName(e.target.value)} />
                  </div>
                  <button className={btn} style={{ alignSelf: 'flex-end' }} disabled={busy} onClick={() => add('kota')}><Plus size={14} className="inline" /> Tambah</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {cities.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-md border border-[#6b6b6b] bg-[#3a3a3a] px-3 py-2 text-sm">
                      <span>{c.name}</span>
                      <button onClick={() => askDel('kota', c.id, c.name)} className="text-gray-400 hover:text-red-400" title="Hapus"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'kec' && (
          <div className={card}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 max-w-2xl">
              <div>
                <span className={lbl}>PROVINSI</span>
                <Combobox options={provOpts} value={selProv} onChange={(v) => { setSelProv(v); setSelCity(''); }} placeholder="Pilih provinsi" />
              </div>
              <div>
                <span className={lbl}>KOTA / KABUPATEN</span>
                <Combobox options={cityOpts} value={selCity} onChange={setSelCity} placeholder="Pilih kota" disabled={!selProv} />
              </div>
            </div>
            {selCity && (
              <>
                <div className="flex gap-2 mb-4">
                  <div className="flex-1">
                    <span className={lbl}>NAMA KECAMATAN</span>
                    <input className={input} placeholder="mis. Balikpapan Kota" value={newName} onChange={(e) => setNewName(e.target.value)} />
                  </div>
                  <button className={btn} style={{ alignSelf: 'flex-end' }} disabled={busy} onClick={() => add('kec')}><Plus size={14} className="inline" /> Tambah</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {districts.map((d) => (
                    <div key={d.id} className="flex items-center justify-between rounded-md border border-[#6b6b6b] bg-[#3a3a3a] px-3 py-2 text-sm">
                      <span>{d.name}</span>
                      <button onClick={() => askDel('kec', d.id, d.name)} className="text-gray-400 hover:text-red-400" title="Hapus"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'kurir' && (
          <div className={card}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 max-w-2xl">
              <div>
                <span className={lbl}>PROVINSI</span>
                <Combobox options={provOpts} value={selProv} onChange={(v) => { setSelProv(v); setSelCity(''); }} placeholder="Pilih provinsi" />
              </div>
              <div>
                <span className={lbl}>KOTA / KABUPATEN</span>
                <Combobox options={cityOpts} value={selCity} onChange={setSelCity} placeholder="Pilih kota" disabled={!selProv} />
              </div>
            </div>
            {selCity && (
              <>
                {editingRateId && (
                  <div className="mb-3 rounded-md border border-blue-400 bg-blue-500/10 px-3 py-2 text-sm text-blue-200">
                    Mode edit: mengubah tarif kurir yang dipilih. Klik ikon pensil biru untuk menyimpan, atau X untuk batal.
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_auto] gap-2 items-end mb-4">
                  <div>
                    <span className={lbl}>KURIR</span>
                    <Combobox options={courierOpts} value={rateCourier} onChange={setRateCourier} placeholder="Pilih kurir" disabled={!!editingRateId} />
                  </div>
                  <div>
                    <span className={lbl}>TARIF (RP/KG)</span>
                    <input className={input} type="number" placeholder="mis. 25000" value={ratePrice} onChange={(e) => setRatePrice(e.target.value)} />
                  </div>
                  <div>
                    <span className={lbl}>ESTIMASI (HARI)</span>
                    <input className={input} type="number" placeholder="mis. 3" value={rateEta} onChange={(e) => setRateEta(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    {editingRateId && (
                      <button className={btnGray} style={{ height: 40 }} onClick={resetRateForm} title="Batal edit"><X size={14} /></button>
                    )}
                    <button className={btn} style={{ height: 40 }} disabled={busy || !rateCourier} onClick={submitRate} title={editingRateId ? 'Simpan perubahan' : 'Tetapkan kurir untuk kota ini'}>
                      {editingRateId ? <Pencil size={14} /> : <Plus size={14} />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  {cityRates.length === 0 && <p className="text-sm text-gray-400">Belum ada kurir untuk kota ini. Customer di kota ini tidak bisa checkout.</p>}
                  {cityRates.map((rt) => (
                    <div key={rt.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm" style={editingRateId === rt.id ? { borderColor: '#58a6ff', background: '#3a3a3a', boxShadow: '0 0 0 1px #58a6ff' } : { borderColor: '#6b6b6b', background: '#3a3a3a' }}>
                      <div>
                        <span className="font-semibold">{rt.courier?.name}</span>
                        <span className="text-gray-400 ml-2">{rupiah(rt.price_per_kg)}/kg · estimasi {rt.eta_days} hari</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => toggleRate(rt.id, rt.is_active)} className={`rounded px-2 py-1 text-xs font-bold ${rt.is_active ? 'bg-green-600/20 text-green-400' : 'bg-gray-600/30 text-gray-400'}`}>
                          {rt.is_active ? 'AKTIF' : 'NONAKTIF'}
                        </button>
                        <button onClick={() => startEdit(rt)} className="text-gray-400 hover:text-blue-400" title="Edit tarif"><Pencil size={14} /></button>
                        <button onClick={() => delRate(rt.id)} className="text-gray-400 hover:text-red-400" title="Hapus"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {confirmDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setConfirmDel(null)} />
          <div className="relative w-full max-w-md rounded-lg border border-red-500/60 bg-[#313131] p-5">
            <div className="flex items-center gap-2 mb-3 text-red-400">
              <AlertTriangle size={18} />
              <h2 className="font-bold">Hapus {confirmDel.kind === 'prov' ? 'Provinsi' : confirmDel.kind === 'kota' ? 'Kota' : 'Kecamatan'}?</h2>
            </div>
            <p className="text-sm text-gray-200 mb-2">Anda akan menghapus <strong>{confirmDel.name}</strong>.</p>
            <p className="text-sm text-gray-400 mb-4">{delWarning}</p>
            <div className="flex justify-end gap-2">
              <button className={btnGray} onClick={() => setConfirmDel(null)}>Batal</button>
              <button className="rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50" disabled={busy} onClick={doDelete}>
                {busy ? 'Menghapus…' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}