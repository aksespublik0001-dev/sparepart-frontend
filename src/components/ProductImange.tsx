'use client';

import { useState } from 'react';
import { Wrench } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
}

export function ProductImage({ src, alt }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex flex-col items-center gap-3 text-gray-300">
        <Wrench className="w-20 h-20" strokeWidth={1} />
        <p className="text-sm text-gray-400">Foto tidak dapat dimuat</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="w-full h-full object-contain p-4"
      onError={() => setFailed(true)}
    />
  );
}