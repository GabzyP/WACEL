import type { ReactNode } from 'react';
import { SubPageHeader } from '@/components/layout/SubPageHeader';

export interface SubPageLayoutProps {
  title: string;
  backTo?: string;
  rightAction?: ReactNode;
  mainClassName?: string;
  children: ReactNode;
}

/**
 * Wrapper sub-halaman dari menu Lainnya:
 * - Header tombol kembali (←) + judul halaman (+ aksi kanan opsional)
 * - TANPA BottomNav sesuai aturan WACEL
 * - Area konten tengah scrollable dalam frame mobile max-w-[430px]
 */
export function SubPageLayout({
  title,
  backTo = '/lainnya',
  rightAction,
  mainClassName = 'pt-gutter-lg gap-gutter-lg',
  children,
}: SubPageLayoutProps) {
  return (
    <div className="min-h-[100dvh] w-full bg-surface-container flex justify-center">
      <div className="w-full max-w-[430px] h-[100dvh] bg-surface flex flex-col overflow-hidden relative sm:border-x sm:border-outline-variant/80 sm:shadow-[0_0_40px_rgba(15,23,42,0.06)]">
        <SubPageHeader
          title={title}
          backTo={backTo}
          rightAction={rightAction}
        />

        <main
          className={[
            'flex-1 overflow-y-auto overscroll-y-contain px-page-margin pb-gutter-xl flex flex-col',
            mainClassName,
          ].join(' ')}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
