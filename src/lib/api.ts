// const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:10000';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      cache: 'no-store',
    });
  } catch (networkErr) {
    console.error(`[apiFetch] NETWORK ERROR ${path}:`, networkErr);
    throw new Error(`Tidak bisa terhubung ke server (${API_BASE}). Pastikan backend berjalan.`);
  }

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      detail = body.error || body.message || JSON.stringify(body);
    } catch {
      try { detail = (await res.text()).slice(0, 300) || `HTTP ${res.status}`; } catch { /* ignore */ }
    }
    if (res.status >= 500) console.error(`[apiFetch] ${res.status} ${options?.method || 'GET'} ${path} →`, detail);
    else console.warn(`[apiFetch] ${res.status} ${options?.method || 'GET'} ${path} →`, detail);
    throw new Error(detail);
  }

  return res.json();
}

export interface User {
  id: string; email: string; full_name: string; phone: string; role: string;
  is_active: boolean; created_at: string; updated_at: string; phone_verified_at: string | null;
  bank_name: string | null; bank_account: string | null; account_holder: string | null;
}

export interface Product {
  id: string; sku: string; name: string; price: number; weight: number; is_active: boolean;
  description?: string | null;
  image_url?: string | null;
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

export const login = (phone: string, password: string) =>
  apiFetch<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ phone, password }) });

export const register = (data: {
  full_name: string; phone: string; password: string; email?: string;
  address?: string; city?: string; province?: string; postal_code?: string;
}) => apiFetch<{ message: string; user: User; token: string }>('/api/auth/register', { method: 'POST', body: JSON.stringify(data) });

export const getMe = (token: string) => apiFetch<{ user: User }>('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });

export const getAddresses = (token: string) =>
  apiFetch<{ addresses: Address[] }>('/api/addresses', { headers: { Authorization: `Bearer ${token}` } });

export const createAddress = (token: string, data: {
  recipient_name: string; phone?: string; address: string; city: string;
  province?: string; postal_code?: string; label?: string; is_default?: boolean;
}) => apiFetch<{ message: string; address: Address }>('/api/addresses', {
  method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data),
});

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

export const checkout = (token: string, data: { address_id: string; courier_id?: string; notes?: string; items: OrderItem[] }) =>
  apiFetch<{ message: string; order: Order }>('/api/checkout', {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data),
  });

export const createOrder = (token: string, data: { address_id: string; courier_id?: string; notes?: string; items: OrderItem[] }) =>
  apiFetch<{ message: string; order: Order }>('/api/orders', {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data),
  });

export const getMyOrders = (token: string, page = 1, limit = 20) =>
  apiFetch<{ total: number; page: number; limit: number; orders: Order[] }>(`/api/orders?page=${page}&limit=${limit}`, { headers: { Authorization: `Bearer ${token}` } });

export const getMyOrderById = (token: string, id: string) =>
  apiFetch<{ order: Order }>(`/api/orders/${id}`, { headers: { Authorization: `Bearer ${token}` } });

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

export const getProfile = (token: string) =>
  apiFetch<{ user: User }>('/api/profile', { headers: { Authorization: `Bearer ${token}` } });

export const updateProfile = (token: string, data: {
  full_name?: string; email?: string;
  bank_name?: string; bank_account?: string; account_holder?: string;
}) => apiFetch<{ message: string; user: User }>('/api/profile', {
  method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data),
});