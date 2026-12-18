// src/lib/api.ts
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:10000';

// ✅ FIX: Deteksi environment untuk conditional logging & error messages
const IS_DEV = process.env.NODE_ENV === 'development';

/** Helper: bangun header Authorization dari token (nullable). */
export function authHeaders(token?: string | null): Record<string, string> | undefined {
  return token ? { Authorization: `Bearer ${token}` } : undefined;
}

/**
 * Fetch wrapper dengan timeout & security hardening.
 * - Error message generik di production (tidak bocorkan URL backend)
 * - Console logging hanya di development
 * - Timeout 15 detik mencegah hanging request
 */
export async function apiFetch<T>(
  path: string,
  options?: Omit<RequestInit, 'headers'> & { headers?: Record<string, string>; token?: string | null },
): Promise<T> {
  const { token, headers, ...rest } = options ?? {};

  // Build headers: skip entry undefined, gabung token + custom headers
  const mergedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  let res: Response;
  try {
    // ✅ FIX: Tambahkan timeout 15 detik untuk cegah hanging request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: mergedHeaders,
      cache: 'no-store',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
  } catch (networkErr: any) {
    // ✅ FIX: Hanya log detail di development. Di production, pesan generik.
    if (IS_DEV) {
      console.error(`[apiFetch] NETWORK ERROR ${path}:`, networkErr);
    }
    
    // ✅ FIX: Jangan bocorkan API_BASE di production error message
    const isTimeout = networkErr?.name === 'AbortError';
    throw new Error(
      isTimeout 
        ? 'Permintaan memakan waktu terlalu lama. Silakan coba lagi.' 
        : 'Tidak dapat terhubung ke server. Silakan periksa koneksi internet Anda.'
    );
  }

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      detail = body.error || body.message || JSON.stringify(body);
    } catch {
      try { detail = (await res.text()).slice(0, 300) || `HTTP ${res.status}`; } catch { /* ignore */ }
    }
    
    // ✅ FIX: Hanya log detail error server di development
    if (IS_DEV) {
      if (res.status >= 500) console.error(`[apiFetch] ${res.status} ${rest.method || 'GET'} ${path} →`, detail);
      else console.warn(`[apiFetch] ${res.status} ${rest.method || 'GET'} ${path} →`, detail);
    }
    
    throw new Error(detail);
  }

  return res.json();
}

/* ===================== TYPES ===================== */
export interface User {
  id: string; email: string; full_name: string; phone: string; role: string;
  is_active: boolean; created_at: string; updated_at: string; phone_verified_at: string | null;
  bank_name: string | null; bank_account: string | null; account_holder: string | null;
}
export interface Product {
  id: string; sku: string; name: string; price: number; weight: number; is_active: boolean;
  description?: string | null; image_url?: string | null;
  brands: { id: string; name: string } | null;
  categories: { id: string; name: string } | null;
  _count: { product_vehicles: number };
}
export interface Category { id: string; name: string; description: string | null; _count: { products: number } }
export interface Brand { id: string; name: string; _count: { products: number } }
export interface Address {
  id: string; user_id: string; label: string | null; recipient_name: string; phone: string | null;
  address: string; city: string; province: string | null; postal_code: string | null;
  is_default: boolean; created_at: string; updated_at: string;
}
export interface CourierRate { province: string; price_per_kg: number; eta_days?: number }
export interface Courier {
  id: string; name: string; type: string; contact_phone?: string | null;
  is_active: boolean; price_per_kg: number; rates: CourierRate[] | null;
}
export interface ProductFilters {
  page?: number; limit?: number; q?: string; category_id?: string; brand_id?: string; sort?: string;
}
export interface OrderItem { product_id: string; quantity: number }
export interface Order {
  id: string; order_number: string; user_id: string; address_id: string | null; courier_id: string | null;
  status: string; subtotal: number; shipping_cost: number; total_amount: number; notes: string | null;
  paid_at: string | null; shipped_at: string | null; delivered_at: string | null;
  created_at: string; updated_at: string;
  order_items: { id: string; product_id: string; product_name: string; sku: string; quantity: number; unit_price: number; subtotal: number }[];
  couriers: { id: string; name: string } | null;
  addresses: { id: string; recipient_name: string; phone: string; address: string; city: string; province: string; postal_code: string } | null;
}

/* ===================== PUBLIC ===================== */
export const getProducts = (filters?: ProductFilters) => {
  const query = new URLSearchParams();
  if (filters?.page) query.set('page', String(filters.page));
  if (filters?.limit) query.set('limit', String(filters.limit));
  if (filters?.q) query.set('q', filters.q);
  if (filters?.category_id) query.set('category_id', filters.category_id);
  if (filters?.brand_id) query.set('brand_id', filters.brand_id);
  if (filters?.sort) query.set('sort', filters.sort);
  return apiFetch<{ total: number; page: number; limit: number; total_pages: number; products: Product[] }>(`/api/products?${query}`);
};
export const getCategories = () => apiFetch<{ categories: Category[] }>('/api/categories');
export const getBrands = () => apiFetch<{ brands: Brand[] }>('/api/brands');
export const getCouriers = () => apiFetch<{ couriers: Courier[] }>('/api/couriers');

/* ===================== AUTH ===================== */
export const login = (phone: string, password: string) =>
  apiFetch<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ phone, password }) });

export const register = (data: {
  full_name: string; phone: string; password: string; email?: string;
  address?: string; city?: string; province?: string; postal_code?: string;
}) => apiFetch<{ message: string; user: User; token: string }>('/api/auth/register', { method: 'POST', body: JSON.stringify(data) });

export const getMe = (token?: string | null) =>
  apiFetch<{ user: User }>('/api/auth/me', { token });

/* ===================== ADDRESS ===================== */
export const getAddresses = (token?: string | null) =>
  apiFetch<{ addresses: Address[] }>('/api/addresses', { token });

export const createAddress = (token: string | null | undefined, data: {
  recipient_name: string; phone?: string; address: string; city: string;
  province?: string; postal_code?: string; label?: string; is_default?: boolean;
}) => apiFetch<{ message: string; address: Address }>('/api/addresses', {
  method: 'POST', token, body: JSON.stringify(data),
});

/* ===================== ORDER ===================== */
export const checkout = (token: string | null | undefined, data: { address_id: string; courier_id?: string; notes?: string; items: OrderItem[] }) =>
  apiFetch<{ message: string; order: Order }>('/api/checkout', { method: 'POST', token, body: JSON.stringify(data) });

export const createOrder = (token: string | null | undefined, data: { address_id: string; courier_id?: string; notes?: string; items: OrderItem[] }) =>
  apiFetch<{ message: string; order: Order }>('/api/orders', { method: 'POST', token, body: JSON.stringify(data) });

export const getMyOrders = (token?: string | null, page = 1, limit = 20) =>
  apiFetch<{ total: number; page: number; limit: number; orders: Order[] }>(`/api/orders?page=${page}&limit=${limit}`, { token });

// FIX: swap parameter order — id (required) dulu, token (optional) belakangan
export const getMyOrderById = (id: string, token?: string | null) =>
  apiFetch<{ order: Order }>(`/api/orders/${id}`, { token });

/* ===================== PROFILE ===================== */
export const getProfile = (token?: string | null) =>
  apiFetch<{ user: User }>('/api/profile', { token });

export const updateProfile = (token: string | null | undefined, data: {
  full_name?: string; email?: string;
  bank_name?: string; bank_account?: string; account_holder?: string;
}) => apiFetch<{ message: string; user: User }>('/api/profile', { method: 'PUT', token, body: JSON.stringify(data) });

/* ===================== HELPERS ===================== */
export function formatRupiah(angka: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
}
export function estimateShipping(courier: Courier | null, province: string | null | undefined, totalWeight: number): number {
  const kg = Math.max(1, Math.ceil(totalWeight / 1000));
  const prov = String(province ?? '').trim().toLowerCase();
  const rates = Array.isArray(courier?.rates) ? courier!.rates! : [];
  const match = rates.find((r) => String(r.province ?? '').trim().toLowerCase() === prov && prov);
  const perKg = match && Number(match.price_per_kg) > 0
    ? Number(match.price_per_kg)
    : (Number(courier?.price_per_kg) > 0 ? Number(courier!.price_per_kg) : 10000);
  return kg * perKg;
}
export function courierEta(courier: Courier | null, province: string | null | undefined): number | null {
  const prov = String(province ?? '').trim().toLowerCase();
  const rates = Array.isArray(courier?.rates) ? courier!.rates! : [];
  const match = rates.find((r) => String(r.province ?? '').trim().toLowerCase() === prov && prov);
  return match && Number(match.eta_days) > 0 ? Number(match.eta_days) : null;
}