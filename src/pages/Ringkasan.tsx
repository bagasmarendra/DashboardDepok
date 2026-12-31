import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Map as IkonPeta } from 'lucide-react';
import { BelumTersedia, GridKpi, TandaPerubahan } from '../components/dasar.tsx';
import { KartuTren } from '../components/Tren.tsx';
import { ambilBanding } from '../components/Banding.tsx';
import { useDetail, useGudang, useTahun } from '../context/DataContext.tsx';
import { angka, periode, tampil } from '../lib/format.ts';
import { DEPOK, JABAR, type Gudang } from '../lib/gudang.ts';
import { insightBanding, insightTren, perubahan } from '../lib/insight.ts';

const PILIHAN = [
  { id: 'miskin_persen', tab: 'Kemiskinan', judul: 'Apakah penduduk miskin di Depok berkurang?', deskripsi: 'Persentase penduduk yang pengeluarannya di bawah garis kemiskinan.' },
  { id: 'tpt', tab: 'Pengangguran', judul: 'Apakah mencari kerja di Depok makin mudah?', deskripsi: 'Dari setiap 100 orang yang siap bekerja, berapa yang belum mendapat pekerjaan.' },
  { id: 'ipm', tab: 'Kualitas hidup', judul: 'Apakah kualitas hidup warga Depok meningkat?', deskripsi: 'Indeks Pembangunan Manusia merangkum kesehatan, pendidikan, dan daya beli.' },
  { id: 'lpe', tab: 'Ekonomi', judul: 'Seberapa cepat perekonomian Depok berkembang?', deskripsi: 'Pertumbuhan ekonomi dibandingkan tahun sebelumnya.' },
  { id: 'penduduk', tab: 'Penduduk', judul: 'Berapa banyak penduduk Depok dari tahun ke tahun?', deskripsi: 'Jumlah penduduk menurut proyeksi BPS.' },
] as const;

function Sorotan({ tahun }: { tahun: number | null }) {
  const g = useGudang();
  const { buka } = useDetail();
  const i = g.indikator('penduduk');
  const o = g.pada('penduduk', tahun);
  const lalu = o && g.sebelum(o);
  const jabar = o && g.pada('penduduk', o.y, JABAR);
  return (
    <section className="grid overflow-hidden rounded-2xl bg-navy-900 text-white lg:grid-cols-[1.35fr_1fr]">
      <div className="relative overflow-hidden p-6 sm:p-9">
        <img src="./favicon.svg" alt="" className="pointer-events-none absolute -right-16 -bottom-20 size-72 opacity-[0.09]" />
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Wajah Kota Depok</h1>
        {o ? (
          <button onClick={() => buka('penduduk')} className="mt-5 block text-left">
            <span className="block text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">{tampil(i, o.v).angka}</span>
            <span className="mt-3 block text-lg text-langit-100">orang tinggal di Depok, {periode(o)}</span>
          </button>
        ) : (
          <div className="mt-5 max-w-sm rounded-xl bg-white p-5 text-tinta"><BelumTersedia id="penduduk" tahun={tahun} ringkas /></div>
        )}
        {o && jabar && <p className="mt-1 text-langit-100">Sekitar {angka((o.v / jabar.v) * 100, 1)}% dari seluruh penduduk Jawa Barat.</p>}
        {lalu && o && <div className="mt-4"><TandaPerubahan p={perubahan(i, lalu.v, o.v)} sejak={String(lalu.y)} terang /></div>}
      </div>
      <dl className="grid grid-cols-1 divide-y divide-navy-700 border-navy-700 bg-navy-800 max-lg:border-t lg:border-l">
        {(['laju_penduduk', 'kepadatan'] as const).map((id) => {
          const k = g.indikator(id);
          const n = g.pada(id, tahun);
          return (
            <button key={id} onClick={() => buka(id)} className="flex flex-col justify-center px-6 py-6 text-left transition-colors hover:bg-navy-700 sm:px-8">
              <dt className="text-sm font-semibold text-langit">{k.nama}</dt>
              <dd className="mt-1.5 text-3xl font-extrabold">
                {n ? tampil(k, n.v).angka : 'Belum tersedia'}
                {n && <span className="ml-2 text-sm font-medium text-langit-100">{[tampil(k, n.v).satuan, periode(n)].filter(Boolean).join(', ')}</span>}
              </dd>
              <dd className="mt-1 text-sm text-langit-100">{k.definisi}</dd>
            </button>
          );
        })}
      </dl>
    </section>
  );
}

const TANYA: { tanya: string; ke: string; jawab: (g: Gudang) => string }[] = [
  { tanya: 'Bagaimana perkembangan jumlah penduduk?', ke: '/demografi', jawab: (g) => insightTren(g.indikator('penduduk'), g.seri('penduduk')) },
  { tanya: 'Bagaimana kondisi ekonominya?', ke: '/ekonomi', jawab: (g) => insightTren(g.indikator('lpe'), g.seri('lpe')) },
  { tanya: 'Berapa banyak warga yang hidup dalam kemiskinan?', ke: '/sosial', jawab: (g) => insightTren(g.indikator('miskin_persen'), g.seri('miskin_persen')) },
  { tanya: 'Berapa lama harapan hidup warganya?', ke: '/kesehatan', jawab: (g) => insightTren(g.indikator('uhh'), g.seri('uhh')) },
  { tanya: 'Bagaimana kondisi pekerjaan warganya?', ke: '/ketenagakerjaan', jawab: (g) => insightTren(g.indikator('tpt'), g.seri('tpt')) },
  {
    tanya: 'Bagaimana Depok dibanding kota tetangga?', ke: '/perbandingan',
    jawab: (g) => insightBanding(g, g.indikator('miskin_persen'), ambilBanding(g, 'miskin_persen', null, Object.keys(g.data.wilayah)), DEPOK),
  },
];

export default function Ringkasan() {
  const g = useGudang();
  const [tahun] = useTahun();
  const { search } = useLocation();
  const [pilih, setPilih] = useState(0);
  const p = PILIHAN[pilih]!;
  return (
    <>
      <Sorotan tahun={tahun} />
      <div className="mt-4"><GridKpi ids={['miskin_persen', 'tpt', 'ipm', 'lpe', 'pdrb_adhb']} tahun={tahun} /></div>
      <Link to="/peta" className="group mt-4 flex items-center gap-4 rounded-2xl border border-garis bg-langit-100 p-5 transition-colors hover:border-biru sm:px-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy-900 text-white"><IkonPeta size={21} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold sm:text-lg">Jelajahi 11 kecamatan lewat peta</span>
          <span className="block text-sm leading-relaxed text-redup">Lihat penduduk, sekolah, tenaga kesehatan, dan koperasi di tiap kecamatan, lalu bandingkan dari tahun ke tahun.</span>
        </span>
        <ArrowRight size={20} className="shrink-0 text-biru transition-transform group-hover:translate-x-1" aria-hidden />
      </Link>

      <section className="mt-10">
        <h2 className="text-xl font-bold sm:text-2xl">Perkembangan dari tahun ke tahun</h2>
        <div role="group" aria-label="Pilih topik grafik" className="my-4 flex flex-wrap gap-2">
          {PILIHAN.map((x, k) => (
            <button
              key={x.id} aria-pressed={k === pilih} onClick={() => setPilih(k)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${k === pilih ? 'border-navy-900 bg-navy-900 text-white' : 'border-garis bg-white text-redup hover:border-biru hover:text-tinta'}`}
            >
              {x.tab}
            </button>
          ))}
        </div>
        <KartuTren key={p.id} id={p.id} judul={p.judul} deskripsi={p.deskripsi} jabar />
      </section>

      <section className="mt-12">
        <h2 className="mb-2 text-xl font-bold sm:text-2xl">Apa kata data tentang Depok?</h2>
        <ul className="divide-y divide-garis border-y border-garis">
          {TANYA.map((t) => (
            <li key={t.tanya}>
              <Link to={{ pathname: t.ke, search }} className="group grid gap-x-8 gap-y-1 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_auto] md:items-center">
                <span className="font-bold">{t.tanya}</span>
                <span className="leading-relaxed text-redup">{t.jawab(g)}</span>
                <ArrowRight size={20} className="hidden text-biru transition-transform group-hover:translate-x-1 md:block" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
