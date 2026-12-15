import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { StoreLogoHero } from '@/components/StoreLogoHero';
import { Store, Globe, ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Tentang Kami - Seagull Autopart',
  description: 'Seagull Autopart melayani penjualan online dan offline.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="container mx-auto px-4 py-16 sm:py-24">
        {/* ===== TOMBOL BACK — SERAGAM DENGAN HALAMAN LAIN ===== */}
        <Link href="/" className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft size={14} /> Kembali
        </Link>

        <section className="mx-auto max-w-3xl text-center">
          <StoreLogoHero />
          <span className="inline-block rounded-full border border-orange-200 bg-orange-50 px-5 py-1.5 text-sm font-bold uppercase tracking-[0.2em] text-orange-700 mt-6">
            Tentang Kami
          </span>

          <h1 className="mt-8 text-5xl font-extrabold leading-[1.15] tracking-tight text-gray-900 sm:text-6xl">
            Seagull Autopart{' '}
            <span className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-700 bg-clip-text text-transparent">
              Melayani
            </span>
          </h1>

          <p className="mt-6 text-2xl font-bold leading-relaxed text-gray-700 sm:text-3xl">
            Penjualan <span className="text-orange-700">Online</span> dan{' '}
            <span className="text-orange-700">Offline</span>
          </p>

          <p className="mx-auto mt-6 max-w-xl text-base font-medium leading-relaxed text-gray-500 sm:text-lg">
            Sparepart mobil berkualitas dengan harga
            bersahabat dan pengiriman ke seluruh Indonesia.
          </p>
        </section>

        <div className="mx-auto mt-16 grid max-w-4xl gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-orange-600 to-amber-600 text-white shadow-md">
              <Globe size={26} />
            </div>
            <h2 className="mt-5 text-2xl font-bold text-gray-900">Penjualan Online</h2>
            <p className="mt-3 text-base leading-relaxed text-gray-600">
              Belanja sparepart lewat website kapan saja. Pilih kurir, hitung
              ongkir otomatis, dan pesanan dikirim langsung ke rumah Anda.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#0D2B4E] to-[#123A66] text-white shadow-md">
              <Store size={26} />
            </div>
            <h2 className="mt-5 text-2xl font-bold text-gray-900">Penjualan Offline</h2>
            <p className="mt-3 text-base leading-relaxed text-gray-600">
              Kunjungi toko kami untuk konsultasi langsung. Dapatkan bantuan
              memilih part yang tepat sesuai kebutuhan kendaraan Anda.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}