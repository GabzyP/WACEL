import { Outlet } from 'react-router-dom';
import { BottomNav } from '@/components/layout/BottomNav';
import { TopHeader } from '@/components/layout/TopHeader';

/**
 * Layout wrapper mobile-first untuk 4 halaman utama WACEL:
 * - Lebar maksimal layar HP (430px) di tengah jika dibuka di desktop
 * - Fixed TopHeader di atas
 * - Area konten tengah scrollable
 * - Fixed BottomNav (4 tab) di bawah
 */
export function MainLayout() {
  return (
    <div className="min-h-[100dvh] w-full bg-surface-container flex justify-center">
      <div className="w-full max-w-[430px] h-[100dvh] bg-surface flex flex-col overflow-hidden relative sm:border-x sm:border-outline-variant/80 sm:shadow-[0_0_40px_rgba(15,23,42,0.06)]">
        <TopHeader />

        <main className="flex-1 overflow-y-auto overscroll-y-contain px-page-margin pt-gutter-lg pb-gutter-xl flex flex-col gap-gutter-lg">
          <Outlet />
        </main>

        <BottomNav />
      </div>
    </div>
  );
}
