'use client';

import { Layers } from 'lucide-react';
import { getCategoryIcon } from '@/lib/categoryIcons';

export type Category = { id: string; name: string; description?: string | null; _count?: { products: number } };

export function CategoryFilter({
  categories,
  selectedId,
  onSelect,
  onClear,
}: {
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClear: () => void;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <Layers size={15} className="text-blue-600" />
          Kategori
        </h3>
        {selectedId && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-blue-600 hover:underline"
          >
            Reset
          </button>
        )}
      </div>

      <ul className="space-y-1">
        <li>
          <button
            type="button"
            onClick={onClear}
            className={`w-full text-left px-3 py-2 rounded-md text-sm transition ${
              !selectedId
                ? 'bg-blue-50 text-blue-700 font-semibold'
                : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            Semua Kategori
          </button>
        </li>
        {categories.map((c) => {
          const { icon: Icon, color, bg, border } = getCategoryIcon(c.name);
          const active = selectedId === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onSelect(c.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition ${
                  active
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className={`inline-flex items-center justify-center w-6 h-6 rounded ${bg} ${border} border`}>
                  <Icon size={13} className={color} />
                </span>
                <span className="flex-1 truncate">{c.name}</span>
                {c._count?.products !== undefined && (
                  <span className="text-xs text-gray-400 tabular-nums">{c._count.products}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {categories.length === 0 && (
        <p className="text-xs text-gray-400 text-center py-2">Belum ada kategori.</p>
      )}
    </div>
  );
}