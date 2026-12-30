import { Bagian, GridKpi, JudulHalaman } from '../components/dasar.tsx';
import { KartuBanding } from '../components/Banding.tsx';
import { KartuGrafik } from '../components/KartuGrafik.tsx';
import { KartuTren } from '../components/Tren.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { angka, teksNilai } from '../lib/format.ts';

/** Batas minimum–maksimum resmi yang dipakai BPS dalam menghitung indeks komponen IPM. */
const KOMPONEN = [
  { id: 'uhh', dimensi: 'Kesehatan', min: 20, maks: 85, log: false },
  { id: 'hls', dimensi: 'Pendidikan anak', min: 0, maks: 18, log: false },
  { id: 'rls', dimensi: 'Pendidikan orang dewasa', min: 0, maks: 15, log: false },
  { id: 'pengeluaran', dimensi: 'Daya beli', min: 1007.436, maks: 26572.352, log: true },
] as const;

function KomponenIpm() {
  const g = useGudang();
  const [tahun] = useTahun();
  // Semua komponen harus dari tahun yang sama.
  const calon = tahun ?? g.seri('ipm').map((o) => o.y).filter((y) => KOMPONEN.every((k) => g.pada(k.id, y))).at(-1) ?? null;
  const isi = calon === null ? [] : KOMPONEN.flatMap((k) => {
    const o = g.pada(k.id, calon);
    if (!o) return [];
    const f = k.log ? Math.log : (x: number) => x;
    return [{ ...k, o, skor: ((f(o.v) - f(k.min)) / (f(k.maks) - f(k.min))) * 100 }];
  });
  const lengkap = isi.length === KOMPONEN.length;
  const urut = isi.toSorted((a, b) => b.skor - a.skor);
  return (
    <KartuGrafik
      judul="Apa saja yang membentuk IPM Depok?" deskripsi="Empat komponen IPM, diubah ke skala 0–100 agar bisa dibandingkan. 100 berarti mencapai batas maksimum yang ditetapkan." id="ipm"
      daftar={lengkap ? isi.map((k) => k.o) : []} tahun={tahun}
      insight={lengkap ? `Komponen terkuat adalah ${g.indikator(urut[0]!.id).nama.toLowerCase()}, sedangkan yang paling jauh dari batas maksimum adalah ${g.indikator(urut.at(-1)!.id).nama.toLowerCase()}.` : undefined}
      catatan="Skor 0–100 dihitung dashboard ini dari nilai BPS dengan batas minimum dan maksimum metode IPM BPS; nilai aslinya tertulis di sebelah kanan."
    >
      <ul className="space-y-5">
        {isi.map((k) => (
          <li key={k.id} title={`${g.indikator(k.id).nama}: ${teksNilai(g.indikator(k.id), k.o.v)}, skor ${angka(k.skor, 1)}`}>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-sm"><b>{g.indikator(k.id).nama}</b> <span className="text-redup">({k.dimensi.toLowerCase()})</span></span>
              <span className="text-sm font-bold">{teksNilai(g.indikator(k.id), k.o.v)}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-langit-100"><div className="h-full rounded-full bg-biru" style={{ width: `${k.skor}%` }} /></div>
              <span className="w-10 text-right text-sm text-redup tabular-nums">{angka(k.skor, 1)}</span>
            </div>
          </li>
        ))}
      </ul>
    </KartuGrafik>
  );
}

export default function Sosial() {
  const [tahun] = useTahun();
  return (
    <>
      <JudulHalaman judul="Seberapa sejahtera warga Depok?">Berapa banyak warga yang hidup dalam kemiskinan, dan bagaimana kualitas hidup secara keseluruhan.</JudulHalaman>
      <GridKpi ids={['miskin_persen', 'miskin_jumlah', 'garis_kemiskinan', 'ipm']} tahun={tahun} />
      <Bagian judul="Kemiskinan">
        <div className="grid gap-6 lg:grid-cols-2">
          <KartuTren id="miskin_persen" jabar judul="Apakah penduduk miskin di Depok berkurang?" deskripsi="Persentase penduduk yang pengeluarannya di bawah garis kemiskinan." />
          <KartuBanding id="miskin_persen" judul="Kota mana yang tingkat kemiskinannya paling rendah?" deskripsi="Persentase penduduk miskin pada tahun yang sama." />
          <KartuTren id="miskin_jumlah" judul="Berapa orang yang hidup di bawah garis kemiskinan?" deskripsi="Jumlah penduduk miskin di Kota Depok." />
          <KartuBanding id="garis_kemiskinan" judul="Berapa batas pengeluaran untuk disebut miskin?" deskripsi="Garis kemiskinan per orang per bulan. Makin tinggi, makin mahal biaya kebutuhan dasar di kota itu." />
        </div>
      </Bagian>
      <Bagian judul="Kualitas hidup (IPM)">
        <div className="grid gap-6 lg:grid-cols-2">
          <KartuTren id="ipm" jabar judul="Apakah kualitas hidup warga Depok meningkat?" deskripsi="Indeks Pembangunan Manusia (IPM) merangkum kesehatan, pendidikan, dan daya beli." />
          <KomponenIpm />
        </div>
      </Bagian>
      <Bagian judul="Komponen kesejahteraan"><GridKpi ids={['uhh', 'rls', 'hls', 'pengeluaran']} tahun={tahun} /></Bagian>
    </>
  );
}
