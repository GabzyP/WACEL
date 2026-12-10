import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from 'react-router-dom';
import { useAuth } from '@/components/auth/AuthProvider';
import { MainLayout } from '@/components/layout/MainLayout';
import { AsetPage } from '@/pages/AsetPage';
import { EtalasePage } from '@/pages/EtalasePage';
import { LainnyaPage } from '@/pages/LainnyaPage';
import { RingkasanPage } from '@/pages/RingkasanPage';
import { MasukPage } from '@/pages/auth/MasukPage';
import { UsahaOnboardingPage } from '@/pages/auth/UsahaOnboardingPage';
import { AnggotaKeluargaPage } from '@/pages/lainnya/AnggotaKeluargaPage';
import { CaraPakaiTentangPage } from '@/pages/lainnya/CaraPakaiTentangPage';
import { EksporCadanganPage } from '@/pages/lainnya/EksporCadanganPage';
import { GantiPinPage } from '@/pages/lainnya/GantiPinPage';
import { HutangPiutangPage } from '@/pages/lainnya/HutangPiutangPage';
import { KelolaAsetPage } from '@/pages/lainnya/KelolaAsetPage';
import { KelolaKategoriPage } from '@/pages/lainnya/KelolaKategoriPage';
import { KelolaProdukPage } from '@/pages/lainnya/KelolaProdukPage';
import { KeluarOtomatisPage } from '@/pages/lainnya/KeluarOtomatisPage';
import { LaporanPage } from '@/pages/lainnya/LaporanPage';
import { ProfilSayaPage } from '@/pages/lainnya/ProfilSayaPage';
import { ProfilUsahaPage } from '@/pages/lainnya/ProfilUsahaPage';
import { RiwayatLengkapPage } from '@/pages/lainnya/RiwayatLengkapPage';
import { UkuranTeksPage } from '@/pages/lainnya/UkuranTeksPage';

function AuthLoadingSplash() {
  return (
    <div className="min-h-[100dvh] bg-surface flex items-center justify-center">
      <div className="flex flex-col items-center gap-gutter-md">
        <div className="w-12 h-12 rounded-lg bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shadow-hero-primary">
          W
        </div>
        <p className="font-label text-label-md text-on-surface-variant">
          Memeriksa sesi akun WACEL…
        </p>
      </div>
    </div>
  );
}

/**
 * Menjaga seluruh halaman utama & sub-halaman Lainnya:
 * - Jika Supabase aktif dan belum masuk -> arahkan ke /masuk
 * - Jika sudah masuk tetapi belum terhubung ke business_id -> arahkan ke /usaha
 * - Jika sesi sudah dicache di lokal (offline) -> langsung izinkan akses tanpa terpental
 */
function RequireBusinessRoute() {
  const { session, isHydrating, isConfigured } = useAuth();

  if (isHydrating) {
    return <AuthLoadingSplash />;
  }

  if (isConfigured) {
    if (!session) {
      return <Navigate to="/masuk" replace />;
    }
    if (!session.businessId) {
      return <Navigate to="/usaha" replace />;
    }
  }

  return <Outlet />;
}

function PublicAuthRoute() {
  const { session, isHydrating, isConfigured } = useAuth();

  if (isHydrating) {
    return <AuthLoadingSplash />;
  }

  if (isConfigured && session) {
    return <Navigate to={session.businessId ? '/' : '/usaha'} replace />;
  }

  return <MasukPage />;
}

function OnboardingRoute() {
  const { session, isHydrating, isConfigured } = useAuth();

  if (isHydrating) {
    return <AuthLoadingSplash />;
  }

  if (isConfigured && !session) {
    return <Navigate to="/masuk" replace />;
  }

  return <UsahaOnboardingPage />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Halaman Auth & Onboarding (tanpa TopHeader & tanpa BottomNav) */}
        <Route path="/masuk" element={<PublicAuthRoute />} />
        <Route path="/usaha" element={<OnboardingRoute />} />

        {/* Rute Terproteksi (memerlukan sesi & business_id saat Supabase aktif) */}
        <Route element={<RequireBusinessRoute />}>
          {/* 4 Halaman Utama (dengan Fixed TopHeader & Fixed BottomNav) */}
          <Route element={<MainLayout />}>
            <Route index element={<RingkasanPage />} />
            <Route path="etalase" element={<EtalasePage />} />
            <Route path="aset" element={<AsetPage />} />
            <Route path="lainnya" element={<LainnyaPage />} />
          </Route>

          {/* Sub-Halaman Lainnya (dengan Header Kembali ←, TANPA BottomNav) */}
          <Route path="lainnya/profil-saya" element={<ProfilSayaPage />} />
          <Route path="lainnya/profil-usaha" element={<ProfilUsahaPage />} />
          <Route
            path="lainnya/anggota-keluarga"
            element={<AnggotaKeluargaPage />}
          />
          <Route path="lainnya/kelola-produk" element={<KelolaProdukPage />} />
          <Route
            path="lainnya/kelola-kategori-produk"
            element={<KelolaKategoriPage />}
          />
          <Route
            path="lainnya/hutang-dan-piutang"
            element={<HutangPiutangPage />}
          />
          <Route path="lainnya/kelola-aset" element={<KelolaAsetPage />} />
          <Route path="lainnya/laporan" element={<LaporanPage />} />
          <Route
            path="lainnya/ekspor-dan-cadangan-data"
            element={<EksporCadanganPage />}
          />
          <Route
            path="lainnya/riwayat-lengkap"
            element={<RiwayatLengkapPage />}
          />
          <Route
            path="lainnya/ganti-kata-sandi-pin"
            element={<GantiPinPage />}
          />
          <Route
            path="lainnya/keluar-otomatis"
            element={<KeluarOtomatisPage />}
          />
          <Route path="lainnya/ukuran-teks" element={<UkuranTeksPage />} />
          <Route
            path="lainnya/cara-pakai-dan-tentang"
            element={<CaraPakaiTentangPage />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
