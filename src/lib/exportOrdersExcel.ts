import * as XLSX from 'xlsx';

export interface ExportOrderItem {
  sku?: string;
  product_name?: string;
  quantity?: number;
  unit_price?: number;
  subtotal?: number;
}

export interface ExportOrder {
  order_number?: string;
  created_at?: string;
  status?: string;
  users?: { full_name?: string } | null;
  customer_name?: string;
  addresses?: { recipient_name?: string } | null;
  order_items?: ExportOrderItem[];
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'MENUNGGU BAYAR',
  paid: 'DIBAYAR',
  shipped: 'DIKIRIM',
  delivered: 'SELESAI',
  cancelled: 'DIBATALKAN',
};

const STATUS_FILL: Record<string, string> = {
  'MENUNGGU BAYAR': 'FFF3C4',
  'DIBAYAR': 'D6E9FF',
  'DIKIRIM': 'EAD9FF',
  'SELESAI': 'D8F5DC',
  'DIBATALKAN': 'FFD9D6',
};

const tgl = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function buildOrderRows(orders: ExportOrder[]) {
  const rows: Record<string, any>[] = [];
  for (const o of orders) {
    const customer =
      o.users?.full_name || o.customer_name || o.addresses?.recipient_name || '';
    const status = STATUS_LABEL[o.status ?? ''] ?? o.status ?? '';
    const items = o.order_items ?? [];
    if (items.length === 0) {
      rows.push({
        'No Order': o.order_number ?? '',
        Tgl: tgl(o.created_at),
        Customer: customer,
        SKU: '',
        'Nm Barang': '',
        Qty: 0,
        Harga: 0,
        'Total Harga': 0,
        Status: status,
      });
      continue;
    }
    for (const i of items) {
      const qty = Number(i.quantity ?? 0);
      const harga = Number(i.unit_price ?? 0);
      rows.push({
        'No Order': o.order_number ?? '',
        Tgl: tgl(o.created_at),
        Customer: customer,
        SKU: i.sku ?? '',
        'Nm Barang': i.product_name ?? '',
        Qty: qty,
        Harga: harga,
        'Total Harga': Number(i.subtotal ?? qty * harga),
        Status: status,
      });
    }
  }
  return rows;
}

export function exportOrdersToExcel(orders: ExportOrder[], filename?: string) {
  const rows = buildOrderRows(orders);
  const ws: any = XLSX.utils.json_to_sheet(rows, {
    header: ['No Order', 'Tgl', 'Customer', 'SKU', 'Nm Barang', 'Qty', 'Harga', 'Total Harga', 'Status'],
  });
  ws['!cols'] = [
    { wch: 22 }, // No Order
    { wch: 18 }, // Tgl
    { wch: 22 }, // Customer
    { wch: 16 }, // SKU
    { wch: 36 }, // Nm Barang
    { wch: 6 },  // Qty
    { wch: 14 }, // Harga
    { wch: 16 }, // Total Harga
    { wch: 18 }, // Status
  ];

  rows.forEach((r, idx) => {
    const fill = STATUS_FILL[r.Status];
    if (!fill) return;
    const ref = XLSX.utils.encode_cell({ r: idx + 1, c: 8 });
    if (!ws[ref]) return;
    ws[ref].s = { fill: { fgColor: { rgb: fill } } };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Order Customer');
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const name =
    filename ??
    `order-customer-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.xlsx`;
  XLSX.writeFile(wb, name);
  return rows.length;
}