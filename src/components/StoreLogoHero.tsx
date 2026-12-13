'use client';

import { useEffect, useState } from 'react';
import { getStoreSettings } from '@/lib/storeSettings';

export function StoreLogoHero() {
  const [store, setStore] = useState({ store_name: 'SparepartKu', logo_url: '', description: '' });

  useEffect(() => {
    getStoreSettings().then(setStore);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4">
      {store.logo_url ? (
        <img src={store.logo_url} alt={store.store_name} className="h-24 w-auto rounded-xl object-contain shadow-lg" />
      ) : (
        <div className="h-24 w-24 flex items-center justify-center rounded-xl bg-gradient-to-br from-orange-700 to-amber-700 text-3xl font-bold text-white shadow-[0_0_20px_rgba(194,65,12,0.6)]">
          {store.store_name.charAt(0)}
        </div>
      )}
      {store.description && (
        <p className="text-base text-gray-600 max-w-md">{store.description}</p>
      )}
    </div>
  );
}