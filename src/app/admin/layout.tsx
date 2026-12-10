import type { Metadata } from 'next';

// ✅ Paksa semua halaman admin render di runtime (tidak di-prerender saat build)
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Admin — SparepartKu' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}