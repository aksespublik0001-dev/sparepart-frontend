import { apiFetch } from './api';

interface StoreSettings {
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

let cachedSettings: StoreSettings | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 30 * 1000; // 30 detik (dari 5 menit)

export async function getStoreSettings(): Promise<StoreSettings> {
  const now = Date.now();
  if (cachedSettings && now - cacheTimestamp < CACHE_TTL) {
    return cachedSettings;
  }

  try {
    const res = await apiFetch<any>('/api/store-settings');
    const data = res?.store_settings;
    if (data) {
      cachedSettings = {
        store_name: data.store_name ?? 'SparepartKu',
        address: data.address ?? '',
        city: data.city ?? '',
        province: data.province ?? '',
        postal_code: data.postal_code ?? '',
        phone: data.phone ?? '',
        email: data.email ?? '',
        operating_hours: data.operating_hours ?? '',
        logo_url: data.logo_url ?? '',
        description: data.description ?? '',
      };
      cacheTimestamp = now;
      return cachedSettings;
    }
  } catch (err) {
    console.warn('[storeSettings] Gagal fetch:', err);
  }

  // Fallback default
  return {
    store_name: 'SparepartKu',
    address: '',
    city: '',
    province: '',
    postal_code: '',
    phone: '',
    email: '',
    operating_hours: '',
    logo_url: '',
    description: '',
  };
}

export function clearStoreSettingsCache() {
  cachedSettings = null;
  cacheTimestamp = 0;
}