import { useState } from 'react';
import {
  Banknote,
  CakeSlice,
  Landmark,
  Package,
  Smartphone,
} from 'lucide-react';

export type MediaFallbackKind = 'sembako' | 'kue' | 'cash' | 'bri' | 'jolona';

export interface MediaThumbProps {
  src?: string;
  alt: string;
  fallbackKind: MediaFallbackKind;
  className?: string;
  iconClassName?: string;
}

const FALLBACK_STYLES: Record<
  MediaFallbackKind,
  { bg: string; icon: typeof Package }
> = {
  sembako: {
    bg: 'bg-primary-container text-primary',
    icon: Package,
  },
  kue: {
    bg: 'bg-warning-container text-on-warning-container',
    icon: CakeSlice,
  },
  cash: {
    bg: 'bg-income-container text-on-income-container',
    icon: Banknote,
  },
  bri: {
    bg: 'bg-primary-container text-primary',
    icon: Landmark,
  },
  jolona: {
    bg: 'bg-primary-container text-on-primary-container',
    icon: Smartphone,
  },
};

/**
 * Menampilkan gambar produk/aset dengan fallback lokal rapi jika offline atau gambar gagal dimuat.
 */
export function MediaThumb({
  src,
  alt,
  fallbackKind,
  className = '',
  iconClassName = 'w-6 h-6',
}: MediaThumbProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const { bg, icon: Icon } = FALLBACK_STYLES[fallbackKind];
    return (
      <div
        role="img"
        aria-label={alt}
        className={[
          'flex items-center justify-center shrink-0',
          bg,
          className,
        ].join(' ')}
      >
        <Icon className={iconClassName} strokeWidth={1.9} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={['object-cover bg-surface-container', className].join(' ')}
    />
  );
}
