import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight, Briefcase, Building2, CircleAlert, FlaskConical, GraduationCap, HandHeart, HeartPulse, Info, LayoutDashboard, LineChart, Map as IkonPeta, Menu, RefreshCw, Users, X,
} from 'lucide-react';
import { useGudang, useKeadaanData, useTahun } from '../context/DataContext.tsx';
import { tanggal } from '../lib/format.ts';
import { BatasGalat } from './BatasGalat.tsx';
import { DialogDetail } from './DialogDetail.tsx';

const MENU = [
  { ke: '/', nama: 'Ringkasan', ikon: LayoutDashboard },
  { ke: '/peta', nama: 'Peta Kecamatan', ikon: IkonPeta },
  { ke: '/lab', nama: 'Depok Analytics Lab', ikon: FlaskConical },
  { ke: '/demografi', nama: 'Demografi', ikon: Users },
  { ke: '/ekonomi', nama: 'Ekonomi', ikon: Building2 },
  { ke: '/sosial', nama: 'Sosial', ikon: HandHeart },
  { ke: '/pendidikan', nama: 'Pendidikan', ikon: GraduationCap },
  { ke: '/kesehatan', nama: 'Kesehatan', ikon: HeartPulse },
  { ke: '/ketenagakerjaan', nama: 'Ketenagakerjaan', ikon: Briefcase },
];
const ALAT = [
  { ke: '/perbandingan', nama: 'Perbandingan Daerah', ikon: ArrowLeftRight },
  { ke: '/jelajah', nama: 'Bandingkan Indikator', ikon: LineChart },
  { ke: '/tentang', nama: 'Tentang Data', ikon: Info },
];

function Merek() {
  return (
    <div className="flex items-center gap-3">
      <img src="./favicon.svg" alt="" className="size-10" />
      <div>
        <p className="text-[15px] leading-tight font-extrabold text-white">Depok Data Center</p>
        <p className="text-xs text-langit">Mengenal Depok Melalui Data</p>
      </div>
    </div>
  );
}

function Navigasi({ onPilih }: { onPilih?: () => void }) {
  // Hanya filter tahun yang dibawa antarhalaman; pengaturan peta tetap milik halaman peta.
  const tahun = new URLSearchParams(useLocation().search).get('tahun');
  const search = tahun ? `?tahun=${tahun}` : '';
  const tautan = ({ ke, nama, ikon: Ikon }: (typeof MENU)[number]) => (
    <li key={ke}>
      <NavLink
        to={{ pathname: ke, search }}
        end={ke === '/'}
        onClick={onPilih}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${isActive ? 'bg-white font-bold text-navy-900' : 'font-medium text-langit-100 hover:bg-navy-800'}`
        }
      >
        <Ikon size={18} aria-hidden />
        {nama}
      </NavLink>
    </li>
  );
  return (
    <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-2">
      <ul className="space-y-0.5">{MENU.map(tautan)}</ul>
      <ul className="mt-4 space-y-0.5 border-t border-navy-700 pt-4">{ALAT.map(tautan)}</ul>
    </nav>
  );
}

function KakiSidebar() {
  const { keadaan } = useKeadaanData();
  if (keadaan.status !== 'siap') return null;
  return (
    <p className="border-t border-navy-700 px-6 py-4 text-xs leading-relaxed text-langit">
      Data terakhir diperbarui
      <br />
      <span className="font-semibold text-white">{tanggal(keadaan.gudang.terakhirDiperbarui())}</span>
    </p>
  );
}

function FilterTahun() {
  const g = useGudang();
  const [tahun, atur] = useTahun();
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-redup">
      Tahun data
      <select
        value={tahun ?? ''}
        onChange={(e) => atur(e.target.value ? Number(e.target.value) : null)}
        className="h-10 rounded-lg border border-garis bg-white px-3 pr-8 font-bold text-tinta"
      >
        <option value="">Terbaru</option>
        {g.daftarTahun().map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Memuat() {
  return (
    <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <span className="sr-only">Memuat data…</span>
      {Array.from({ length: 8 }, (_, k) => (
        <div key={k} className="kartu h-36 animate-pulse bg-langit-50" />
      ))}
    </div>
  );
}

function Gagal({ pesan, onUlang }: { pesan: string; onUlang: () => void }) {
  return (
    <div role="alert" className="kartu mx-auto mt-16 max-w-lg p-8 text-center">
      <CircleAlert className="mx-auto text-buruk" size={36} aria-hidden />
      <h1 className="mt-4 text-xl font-bold">Data gagal dimuat</h1>
      <p className="mt-2 text-redup">{pesan} Tidak ada angka yang ditampilkan agar Anda tidak membaca data yang keliru.</p>
      <button onClick={onUlang} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-biru px-4 py-2.5 font-semibold text-white hover:bg-biru-tua">
        <RefreshCw size={16} aria-hidden /> Coba lagi
      </button>
    </div>
  );
}

export function TataLetak() {
  const { keadaan, muatUlang } = useKeadaanData();
  const [laci, setLaci] = useState(false);
  const refLaci = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  /** Peta dan Analytics Lab memakai seluruh layar dan punya pemilih tahun sendiri. */
  const penuh = pathname === '/peta' || pathname === '/lab';
  const pakaiTahun = pathname !== '/tentang' && pathname !== '/jelajah' && !penuh;

  useEffect(() => {
    // Kurung kurawal wajib: di browser terbaru scrollTo mengembalikan Promise.
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    const el = refLaci.current;
    if (laci && !el?.open) el?.showModal();
    if (!laci && el?.open) el.close();
  }, [laci]);

  return (
    <div className="min-h-dvh lg:pl-64">
      <a href="#isi" onClick={(e) => { e.preventDefault(); document.getElementById('isi')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:p-3">
        Langsung ke isi
      </a>
      <aside className="tanpa-cetak fixed inset-y-0 left-0 hidden w-64 flex-col bg-navy-900 lg:flex">
        <div className="px-5 pt-6 pb-5"><Merek /></div>
        <Navigasi />
        <KakiSidebar />
      </aside>

      <dialog ref={refLaci} onClose={() => setLaci(false)} onClick={(e) => e.target === e.currentTarget && setLaci(false)} aria-label="Menu" className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-navy-900 lg:hidden">
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between px-5 pt-6 pb-5">
            <Merek />
            <button onClick={() => setLaci(false)} aria-label="Tutup menu" className="-mr-2 p-2 text-white"><X size={20} /></button>
          </div>
          <Navigasi onPilih={() => setLaci(false)} />
          <KakiSidebar />
        </div>
      </dialog>

      <header className={`tanpa-cetak sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-garis bg-latar/95 px-4 backdrop-blur sm:px-6 lg:px-10 ${penuh ? 'lg:hidden' : ''}`}>
        <div className="flex items-center gap-2 lg:invisible">
          <button onClick={() => setLaci(true)} aria-label="Buka menu" className="-ml-2 p-2"><Menu size={22} /></button>
          <span className="hidden font-extrabold min-[400px]:inline">Depok Data Center</span>
        </div>
        {keadaan.status === 'siap' && pakaiTahun && <FilterTahun />}
      </header>

      <main id="isi" tabIndex={-1} className={penuh ? 'outline-none' : 'mx-auto max-w-7xl px-4 pt-6 pb-16 outline-none sm:px-6 lg:px-10'}>
        {keadaan.status === 'gagal' && <Gagal pesan={keadaan.pesan} onUlang={muatUlang} />}
        {keadaan.status === 'memuat' && <Memuat />}
        {keadaan.status === 'siap' && (
          <>
            <Suspense fallback={<Memuat />}>
              <div key={pathname} className="masuk"><BatasGalat key={pathname}><Outlet /></BatasGalat></div>
            </Suspense>
            <DialogDetail />
          </>
        )}
      </main>
    </div>
  );
}
