import type { Metadata } from 'next';

// ✅ Paksa semua halaman admin render di runtime (tidak di-prerender saat build)
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Admin — SparepartKu' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Sembunyikan footer toko di semua halaman admin */}
      <style>{`
        main ~ footer,
        [data-footer],
        footer[class*="footer"],
        footer {
          display: none !important;
        }
      `}</style>
      {children}
    </>
  );
}