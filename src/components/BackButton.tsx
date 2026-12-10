'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export function BackButton({
  fallback = '/',
  label = 'Kembali',
}: {
  fallback?: string;
  label?: string;
}) {
  const router = useRouter();

  const go = () => {
    if (typeof window !== 'undefined' && window.history.length > 2) {
      router.back();
    } else {
      router.push(fallback);
    }
  };

  return (
    <button
      type="button"
      onClick={go}
      aria-label={label}
      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <ArrowLeft size={15} />
      <span>{label}</span>
    </button>
  );
}