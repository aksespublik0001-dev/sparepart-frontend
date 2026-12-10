import type { Metadata } from 'next';

export const metadata = { title: 'Admin — SparepartKu' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}