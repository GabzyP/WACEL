import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { AsetPage } from '@/pages/AsetPage';
import { EtalasePage } from '@/pages/EtalasePage';
import { LainnyaPage } from '@/pages/LainnyaPage';
import { RingkasanPage } from '@/pages/RingkasanPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<RingkasanPage />} />
          <Route path="etalase" element={<EtalasePage />} />
          <Route path="aset" element={<AsetPage />} />
          <Route path="lainnya" element={<LainnyaPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
