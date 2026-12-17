'use client';

import { useEffect, useRef, useState } from 'react';
import { getStoreSettings } from '@/lib/storeSettings';

interface StoreLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showName?: boolean;
  className?: string;
}

// Ukuran tinggi logo (width otomatis mengikuti rasio gambar asli)
const hMap = {
  sm: 'h-8',
  md: 'h-10',
  lg: 'h-12',
  xl: 'h-16',
};

// Ukuran kotak fallback (persegi)
const boxMap = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

// Ukuran font nama toko
const fontMap = {
  sm: 'text-lg',
  md: 'text-lg',
  lg: 'text-xl',
  xl: 'text-2xl',
};

export function StoreLogo({ size = 'md', showName = true, className = '' }: StoreLogoProps) {
  const [logoUrl, setLogoUrl] = useState('');
  const [storeName, setStoreName] = useState('SparepartKu');
  const [imgError, setImgError] = useState(false);
  const cacheBustRef = useRef<number | null>(null);

  useEffect(() => {
    // Set cache bust timestamp SEKALI per session (bukan setiap render)
    if (cacheBustRef.current === null) {
      cacheBustRef.current = Date.now();
    }

    getStoreSettings().then((s) => {
      setLogoUrl(s.logo_url);
      setStoreName(s.store_name || 'SparepartKu');
      setImgError(false); // Reset error saat URL berubah
    });
  }, []);

  // Tambah cache busting query param (hanya jika ada logoUrl)
  const logoUrlWithCacheBust = logoUrl
    ? `${logoUrl}${logoUrl.includes('?') ? '&' : '?'}v=${cacheBustRef.current}`
    : '';

  if (logoUrl && !imgError) {
    return (
      <div className={`flex items-center gap-2.5 ${className}`}>
        <img
          key={logoUrl} // Force re-mount saat URL berubah
          src={logoUrlWithCacheBust}
          alt={`${storeName} logo`}
          className={`${hMap[size]} w-auto max-w-[160px] object-contain drop-shadow-[0_0_8px_rgba(194,65,12,0.35)]`}
          onError={() => setImgError(true)} // Fallback ke kotak jika load gagal
          loading="eager" // Prioritas load (bukan lazy) untuk logo navbar
        />
        {showName && (
          <span className={`${fontMap[size]} font-bold tracking-tight text-white`}>{storeName}</span>
        )}
      </div>
    );
  }

  // Fallback: kotak huruf pertama
  const initial = storeName.charAt(0).toUpperCase();
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className={`${boxMap[size]} flex items-center justify-center rounded-lg bg-gradient-to-br from-orange-700 to-amber-700 font-bold text-white shadow-[0_0_10px_rgba(194,65,12,0.55)]`}>
        {initial}
      </div>
      {showName && (
        <span className={`${fontMap[size]} font-bold tracking-tight text-white`}>{storeName}</span>
      )}
    </div>
  );
}