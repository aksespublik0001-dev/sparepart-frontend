'use client';

import { useEffect, useState } from 'react';
import { Combobox, type ComboOption } from '@/components/ui/combobox';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api';

export type RegionValue = {
  province_id: string;
  city_id: string;
  district_id: string;
  province: string;
  city: string;
  district: string;
};

export const EMPTY_REGION: RegionValue = {
  province_id: '', city_id: '', district_id: '', province: '', city: '', district: '',
};

export function AddressFields({
  value,
  onChange,
  disabled = false,
}: {
  value: RegionValue;
  onChange: (v: RegionValue) => void;
  disabled?: boolean;
}) {
  const [provinces, setProvinces] = useState<ComboOption[]>([]);
  const [cities, setCities] = useState<ComboOption[]>([]);
  const [districts, setDistricts] = useState<ComboOption[]>([]);

  useEffect(() => {
    apiFetch<{ provinces: any[] }>('/api/regions/provinces')
      .then((r) => setProvinces(r.provinces.map((p) => ({ value: p.id, label: p.name }))))
      .catch(() => setProvinces([]));
  }, []);

  useEffect(() => {
    if (!value.province_id) { setCities([]); return; }
    apiFetch<{ cities: any[] }>(`/api/regions/cities?province_id=${value.province_id}`)
      .then((r) => setCities(r.cities.map((c) => ({ value: c.id, label: c.name }))))
      .catch(() => setCities([]));
  }, [value.province_id]);

  useEffect(() => {
    if (!value.city_id) { setDistricts([]); return; }
    apiFetch<{ districts: any[] }>(`/api/regions/districts?city_id=${value.city_id}`)
      .then((r) => setDistricts(r.districts.map((d) => ({ value: d.id, label: d.name }))))
      .catch(() => setDistricts([]));
  }, [value.city_id]);

  const setProvince = (id: string) => {
    const p = provinces.find((x) => x.value === id);
    onChange({ ...EMPTY_REGION, province_id: id, province: p?.label ?? '' });
  };
  const setCity = (id: string) => {
    const c = cities.find((x) => x.value === id);
    onChange({ ...value, city_id: id, city: c?.label ?? '', district_id: '', district: '' });
  };
  const setDistrict = (id: string) => {
    const d = districts.find((x) => x.value === id);
    onChange({ ...value, district_id: id, district: d?.label ?? '' });
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="space-y-1.5">
        <Label>Provinsi <span className="text-red-500">*</span></Label>
        <Combobox options={provinces} value={value.province_id} onChange={setProvince} placeholder="Pilih provinsi" disabled={disabled} />
      </div>
      <div className="space-y-1.5">
        <Label>Kota / Kabupaten <span className="text-red-500">*</span></Label>
        <Combobox options={cities} value={value.city_id} onChange={setCity} placeholder={value.province_id ? 'Pilih kota' : 'Pilih provinsi dulu'} disabled={disabled || !value.province_id} />
      </div>
      <div className="space-y-1.5">
        <Label>Kecamatan <span className="text-red-500">*</span></Label>
        <Combobox options={districts} value={value.district_id} onChange={setDistrict} placeholder={value.city_id ? 'Pilih kecamatan' : 'Pilih kota dulu'} disabled={disabled || !value.city_id} />
      </div>
    </div>
  );
}