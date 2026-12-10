import { useEffect, useState, type ReactNode } from 'react';
import { ensureDatabaseSeeded } from '@/db';

export interface DatabaseGateProps {
  children: ReactNode;
}

/**
 * Memastikan IndexedDB WACEL terinisialisasi dan terisi seed data
 * saat pertama kali dibuka, serta meminta persistent storage secara senyap
 * agar data offline tidak mudah terhapus oleh browser HP.
 */
export function DatabaseGate({ children }: DatabaseGateProps) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await ensureDatabaseSeeded();
        if (navigator.storage?.persist) {
          navigator.storage.persist().catch(() => {
            // Abaikan jika browser menolak persist secara senyap
          });
        }
        if (!cancelled) {
          setReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal membuka penyimpanan lokal di perangkat.',
          );
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-[100dvh] bg-surface flex items-center justify-center p-page-margin">
        <div className="w-full max-w-[398px] bg-surface-container-lowest rounded-lg p-gutter-xl shadow-card border border-outline-variant/60 flex flex-col gap-gutter-md text-center">
          <h1 className="font-headline text-headline-md text-expense">
            Penyimpanan Lokal Bermasalah
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {error}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[48px] rounded-md bg-primary text-on-primary font-label text-label-lg"
          >
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-[100dvh] bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-lg bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shadow-hero-primary">
            W
          </div>
          <p className="font-label text-label-md text-on-surface-variant">
            Menyiapkan data lokal WACEL…
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
