import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { AsetPage } from '@/pages/AsetPage';
import { EtalasePage } from '@/pages/EtalasePage';
import { LainnyaPage } from '@/pages/LainnyaPage';
import { RingkasanPage } from '@/pages/RingkasanPage';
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

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 4 Halaman Utama (dengan Fixed TopHeader & Fixed BottomNav) */}
        <Route element={<MainLayout />}>
          <Route index element={<RingkasanPage />} />
          <Route path="etalase" element={<EtalasePage />} />
          <Route path="aset" element={<AsetPage />} />
          <Route path="lainnya" element={<LainnyaPage />} />
        </Route>

        {/* 13 Sub-Halaman Lainnya (dengan Header Kembali ←, TANPA BottomNav) */}
        <Route path="lainnya/profil-saya" element={<ProfilSayaPage />} />
        <Route path="lainnya/profil-usaha" element={<ProfilUsahaPage />} />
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

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
