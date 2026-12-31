import { lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PenyediaData } from './context/DataContext.tsx';
import { TataLetak } from './components/TataLetak.tsx';

const Ringkasan = lazy(() => import('./pages/Ringkasan.tsx'));
const Peta = lazy(() => import('./pages/Peta.tsx'));
const Lab = lazy(() => import('./pages/Lab.tsx'));
const Demografi = lazy(() => import('./pages/Demografi.tsx'));
const Ekonomi = lazy(() => import('./pages/Ekonomi.tsx'));
const Sosial = lazy(() => import('./pages/Sosial.tsx'));
const Pendidikan = lazy(() => import('./pages/Pendidikan.tsx'));
const Kesehatan = lazy(() => import('./pages/Kesehatan.tsx'));
const Ketenagakerjaan = lazy(() => import('./pages/Ketenagakerjaan.tsx'));
const Perbandingan = lazy(() => import('./pages/Perbandingan.tsx'));
const Jelajah = lazy(() => import('./pages/Jelajah.tsx'));
const Tentang = lazy(() => import('./pages/Tentang.tsx'));

/** HashRouter: tautan dan muat ulang tetap berfungsi di GitHub Pages tanpa aturan server. */
export function App() {
  return (
    <HashRouter>
      <PenyediaData>
        <Routes>
          <Route element={<TataLetak />}>
            <Route index element={<Ringkasan />} />
            <Route path="peta" element={<Peta />} />
            <Route path="lab" element={<Lab />} />
            <Route path="demografi" element={<Demografi />} />
            <Route path="ekonomi" element={<Ekonomi />} />
            <Route path="sosial" element={<Sosial />} />
            <Route path="pendidikan" element={<Pendidikan />} />
            <Route path="kesehatan" element={<Kesehatan />} />
            <Route path="ketenagakerjaan" element={<Ketenagakerjaan />} />
            <Route path="perbandingan" element={<Perbandingan />} />
            <Route path="jelajah" element={<Jelajah />} />
            <Route path="tentang" element={<Tentang />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </PenyediaData>
    </HashRouter>
  );
}
