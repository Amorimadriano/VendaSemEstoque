'use client';

import { useState } from 'react';
import { ImageOff } from 'lucide-react';

export default function CatalogPhoto({ src, alt, className, priority = false }: {
  src: string; alt: string; className: string; priority?: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  if (!src || attempt >= 2) return (
    <span className="flex flex-col items-center gap-2 text-xs text-stone-600">
      <ImageOff aria-hidden="true" size={24} /> Imagem indisponível
    </span>
  );
  return <img src={attempt === 0 ? `/api/images?src=${encodeURIComponent(src)}` : src}
    alt={alt} className={className} loading={priority ? 'eager' : 'lazy'} referrerPolicy="no-referrer"
    onError={() => setAttempt(n => n + 1)} />;
}
