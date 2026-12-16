import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import './theme.css';
import { AuthProvider } from '@/components/AuthContext';
import { Footer } from '@/components/Footer';
import { ChatWidget } from '@/components/ChatWidget';

// ✅ Paksa semua route render di runtime (tidak di-prerender saat build)
export const dynamic = 'force-dynamic';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SparepartKu - Toko Sparepart Online',
  description: 'Toko sparepart mobil & motor original terlengkap',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={inter.className}>
        <AuthProvider>
          {children}
          <Footer />
          <ChatWidget />
        </AuthProvider>
      </body>
    </html>
  );
}