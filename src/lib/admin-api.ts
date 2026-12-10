import { apiFetch } from '@/lib/api';

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const STATUS_META: Record<OrderStatus, { label: string; hue: string }> = {
  pending: { label: 'Menunggu Bayar', hue: 'var(--amber)' },
  paid: { label: 'Dibayar', hue: 'var(--blue)' },
  shipped: { label: 'Dikirim', hue: 'var(--violet)' },
  delivered: { label: 'Selesai', hue: 'var(--green)' },
  cancelled: { label: 'Dibatalkan', hue: 'var(--red)' },
};

export const ALL_STATUSES: OrderStatus[] = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];

export interface AdminOrderItem {
  id: string; product_name: string; sku: string; quantity: number; unit_price: number; subtotal: number;
}

export interface AdminOrder {
  id: string; order_number: string; status: OrderStatus;
  subtotal: number; shipping_cost: number; total_amount: number; notes: string | null;
  created_at: string; paid_at: string | null; shipped_at: string | null; delivered_at: string | null;
  customer_name: string; customer_phone: string;
  address: { recipient_name: string; phone: string; address: string; city: string; province: string; postal_code: string } | null;
  courier: { id: string; name: string } | null;
  items: AdminOrderItem[];
  history: { status: string; notes: string | null; created_at: string }[];
}

export interface AdminProduct {
  id: string; sku: string; name: string; price: number; weight: number;
  is_active: boolean; deleted_at?: string | null;
  category_id?: string | null; brand_id?: string | null;
  categories: { id: string; name: string } | null;
  brands: { id: string; name: string } | null;
}

export interface AdminCategory { id: string; name: string; description: string | null; _count?: { products: number } }
export interface AdminBrand { id: string; name: string; _count?: { products: number } }
export interface AdminVehicle { id: string; name: string; brand_id?: string | null; brands: { id: string; name: string } | null }

export interface AdminCourier {
  id: string; name: string; type: string; contact_phone?: string | null;
  is_active: boolean; price_per_kg: number; rates: Array<{ province: string; price_per_kg: number; eta_days?: number }> | null;
}

export interface AdminCustomer {
  id: string; full_name: string; phone: string; email: string | null;
  created_at: string; order_count: number; total_spent: number; last_order_at: string | null;
}

function arr<T>(res: any, keys: string[]): T[] {
  if (Array.isArray(res)) return res as T[];
  for (const k of keys) if (Array.isArray(res?.[k])) return res[k] as T[];
  if (Array.isArray(res?.data)) return res.data as T[];
  return [];
}

export function normalizeOrder(o: any): AdminOrder {
  const items = arr<any>(o, ['order_items', 'items']).map((i) => ({
    id: String(i.id ?? i.product_id ?? Math.random()),
    product_name: i.product_name ?? i.name ?? 'Produk',
    sku: i.sku ?? '-', quantity: Number(i.quantity ?? 1),
    unit_price: Number(i.unit_price ?? i.price ?? 0), subtotal: Number(i.subtotal ?? 0),
  }));
  const hist = arr<any>(o, ['order_status_history', 'status_history', 'history']).map((h) => ({
    status: String(h.status ?? h.to_status ?? ''),
    notes: h.notes ?? h.note ?? null,
    created_at: h.created_at ?? h.createdAt ?? new Date().toISOString(),
  }));
  const addr = o.addresses ?? o.address ?? null;
  const cr = o.couriers ?? o.courier ?? null;
  return {
    id: String(o.id), order_number: o.order_number ?? String(o.id).slice(0, 8),
    status: (ALL_STATUSES.includes(o.status) ? o.status : 'pending') as OrderStatus,
    subtotal: Number(o.subtotal ?? 0), shipping_cost: Number(o.shipping_cost ?? 0),
    total_amount: Number(o.total_amount ?? 0), notes: o.notes ?? null,
    created_at: o.created_at ?? new Date().toISOString(),
    paid_at: o.paid_at ?? null, shipped_at: o.shipped_at ?? null, delivered_at: o.delivered_at ?? null,
    customer_name: o.users?.full_name ?? o.customer?.full_name ?? o.user?.full_name ?? addr?.recipient_name ?? 'Tanpa Nama',
    customer_phone: o.users?.phone ?? o.customer?.phone ?? o.user?.phone ?? addr?.phone ?? '-',
    address: addr ? { recipient_name: addr.recipient_name ?? '', phone: addr.phone ?? '', address: addr.address ?? '', city: addr.city ?? '', province: addr.province ?? '', postal_code: addr.postal_code ?? '' } : null,
    courier: cr ? { id: cr.id, name: cr.name } : null,
    items, history: hist,
  };
}

export function normalizeProduct(p: any): AdminProduct {
  return {
    id: String(p.id), sku: p.sku ?? '-', name: p.name ?? 'Tanpa Nama',
    price: Number(p.price ?? 0), weight: Number(p.weight ?? 0),
    is_active: Boolean(p.is_active), deleted_at: p.deleted_at ?? null,
    category_id: p.category_id ?? p.categories?.id ?? null,
    brand_id: p.brand_id ?? p.brands?.id ?? null,
    categories: p.categories ?? null, brands: p.brands ?? null,
  };
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export const adminApi = {
  async orders(token: string): Promise<AdminOrder[]> {
    const res = await apiFetch<any>('/api/admin/orders?page=1&limit=200', { headers: auth(token) });
    return arr<any>(res, ['orders']).map(normalizeOrder);
  },
  async updateStatus(token: string, id: string, status: OrderStatus, notes?: string) {
    const res = await apiFetch<any>(`/api/admin/orders/${id}/status`, {
      method: 'PUT', headers: auth(token), body: JSON.stringify({ status, notes }),
    });
    return normalizeOrder(res.order ?? res);
  },
  async updateShipping(token: string, id: string, shipping_cost: number) {
    const res = await apiFetch<any>(`/api/admin/orders/${id}/shipping`, {
      method: 'PUT', headers: auth(token), body: JSON.stringify({ shipping_cost }),
    });
    return res.order ?? res;
  },

  async products(token: string): Promise<AdminProduct[]> {
    try {
      const res = await apiFetch<any>('/api/admin/products?page=1&limit=200', { headers: auth(token) });
      return arr<any>(res, ['products']).map(normalizeProduct);
    } catch {
      const res = await apiFetch<any>('/api/products?page=1&limit=200');
      return arr<any>(res, ['products']).map(normalizeProduct);
    }
  },
  createProduct: (token: string, data: any) => apiFetch<any>('/api/admin/products', { method: 'POST', headers: auth(token), body: JSON.stringify(data) }),
  updateProduct: (token: string, id: string, data: any) => apiFetch<any>(`/api/admin/products/${id}`, { method: 'PUT', headers: auth(token), body: JSON.stringify(data) }),
  deleteProduct: (token: string, id: string) => apiFetch<any>(`/api/admin/products/${id}`, { method: 'DELETE', headers: auth(token) }),

  async categories(token: string): Promise<AdminCategory[]> {
    try { const r = await apiFetch<any>('/api/admin/categories', { headers: auth(token) }); return arr<AdminCategory>(r, ['categories']); }
    catch { const r = await apiFetch<any>('/api/categories'); return arr<AdminCategory>(r, ['categories']); }
  },
  createCategory: (token: string, data: any) => apiFetch<any>('/api/admin/categories', { method: 'POST', headers: auth(token), body: JSON.stringify(data) }),
  updateCategory: (token: string, id: string, data: any) => apiFetch<any>(`/api/admin/categories/${id}`, { method: 'PUT', headers: auth(token), body: JSON.stringify(data) }),
  deleteCategory: (token: string, id: string) => apiFetch<any>(`/api/admin/categories/${id}`, { method: 'DELETE', headers: auth(token) }),

  async brands(token: string): Promise<AdminBrand[]> {
    try { const r = await apiFetch<any>('/api/admin/brands', { headers: auth(token) }); return arr<AdminBrand>(r, ['brands']); }
    catch { const r = await apiFetch<any>('/api/brands'); return arr<AdminBrand>(r, ['brands']); }
  },
  createBrand: (token: string, data: any) => apiFetch<any>('/api/admin/brands', { method: 'POST', headers: auth(token), body: JSON.stringify(data) }),
  updateBrand: (token: string, id: string, data: any) => apiFetch<any>(`/api/admin/brands/${id}`, { method: 'PUT', headers: auth(token), body: JSON.stringify(data) }),
  deleteBrand: (token: string, id: string) => apiFetch<any>(`/api/admin/brands/${id}`, { method: 'DELETE', headers: auth(token) }),

  async vehicles(token: string): Promise<AdminVehicle[]> {
    try { const r = await apiFetch<any>('/api/admin/vehicles', { headers: auth(token) }); return arr<AdminVehicle>(r, ['vehicles']); }
    catch { const r = await apiFetch<any>('/api/vehicles'); return arr<AdminVehicle>(r, ['vehicles']); }
  },
  createVehicle: (token: string, data: any) => apiFetch<any>('/api/admin/vehicles', { method: 'POST', headers: auth(token), body: JSON.stringify(data) }),
  updateVehicle: (token: string, id: string, data: any) => apiFetch<any>(`/api/admin/vehicles/${id}`, { method: 'PUT', headers: auth(token), body: JSON.stringify(data) }),
  deleteVehicle: (token: string, id: string) => apiFetch<any>(`/api/admin/vehicles/${id}`, { method: 'DELETE', headers: auth(token) }),

  async couriers(token: string): Promise<AdminCourier[]> {
    try { const r = await apiFetch<any>('/api/admin/couriers', { headers: auth(token) }); return arr<AdminCourier>(r, ['couriers']); }
    catch { const r = await apiFetch<any>('/api/couriers'); return arr<AdminCourier>(r, ['couriers']); }
  },
  createCourier: (token: string, data: any) => apiFetch<any>('/api/admin/couriers', { method: 'POST', headers: auth(token), body: JSON.stringify(data) }),
  updateCourier: (token: string, id: string, data: any) => apiFetch<any>(`/api/admin/couriers/${id}`, { method: 'PUT', headers: auth(token), body: JSON.stringify(data) }),
  deleteCourier: (token: string, id: string) => apiFetch<any>(`/api/admin/couriers/${id}`, { method: 'DELETE', headers: auth(token) }),

  async customers(token: string): Promise<AdminCustomer[]> {
    const res = await apiFetch<any>('/api/admin/users', { headers: auth(token) });
    return arr<AdminCustomer>(res, ['users']);
  },
};

export const rupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

export const tgl = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export const hari = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(new Date(iso));