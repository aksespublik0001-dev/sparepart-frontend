'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import { getStoreSettings } from '@/lib/storeSettings';

export function Footer() {
  const [store, setStore] = useState({
    store_name: 'SparepartKu',
    address: '',
    city: '',
    province: '',
    postal_code: '',
    phone: '',
    email: '',
    operating_hours: '',
    logo_url: '',
    description: '',
  });

  useEffect(() => {
    getStoreSettings().then(setStore);
  }, []);

  const addrLine = [store.address, store.city, store.province, store.postal_code].filter(Boolean).join(', ');

  return (
    <footer className="w-full border-t-2 border-orange-600 bg-gradient-to-r from-[#081C33] via-[#0D2B4E] to-[#123A66] text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            {store.logo_url ? (
              <img src={store.logo_url} alt={store.store_name} className="h-12 w-auto rounded-lg object-contain mb-3" />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-orange-700 to-amber-700 font-bold text-white shadow-[0_0_10px_rgba(194,65,12,0.55)] mb-3">
                {store.store_name.charAt(0)}
              </div>
            )}
            <h3 className="text-lg font-bold">{store.store_name}</h3>
            <p className="mt-2 text-sm text-slate-300">{store.description || 'Toko sparepart mobil & motor original terlengkap'}</p>
          </div>

          {/* Alamat */}
          {addrLine && (
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-amber-300 mb-3">Alamat Toko</h4>
              <div className="flex items-start gap-2 text-sm text-slate-300">
                <MapPin size={14} className="mt-0.5 flex-shrink-0 text-amber-400" />
                <span>{addrLine}</span>
              </div>
            </div>
          )}

          {/* Kontak */}
          {(store.phone || store.email) && (
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-amber-300 mb-3">Kontak</h4>
              {store.phone && (
                <div className="flex items-center gap-2 text-sm text-slate-300 mb-2">
                  <Phone size={14} className="text-amber-400" />
                  <span>{store.phone}</span>
                </div>
              )}
              {store.email && (
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <Mail size={14} className="text-amber-400" />
                  <span>{store.email}</span>
                </div>
              )}
            </div>
          )}

          {/* Jam Operasional */}
          {store.operating_hours && (
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-amber-300 mb-3">Jam Operasional</h4>
              <div className="flex items-start gap-2 text-sm text-slate-300">
                <Clock size={14} className="mt-0.5 flex-shrink-0 text-amber-400" />
                <span>{store.operating_hours}</span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-white/10 text-center text-sm text-slate-400">
          Powered by Aracelli @2026
        </div>
      </div>
    </footer>
  );
}