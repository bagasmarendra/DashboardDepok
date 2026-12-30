import { Bagian, GridKpi, JudulHalaman } from '../components/dasar.tsx';
import { KartuBanding } from '../components/Banding.tsx';
import { KartuGrafik } from '../components/KartuGrafik.tsx';
import { KartuTren } from '../components/Tren.tsx';
import { GrafikBatang } from '../charts/GrafikBatang.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { angka } from '../lib/format.ts';

export default function Ketenagakerjaan() {
  const g = useGudang();
  const [tahun] = useTahun();
  const muda = g.pada('tpt_pemuda', tahun);
  const umum = muda && g.pada('tpt', muda.y);
  const usia = muda && umum ? [{ nama: 'Usia muda (16–30)', o: muda, sorot: true }, { nama: 'Semua umur (15+)', o: umum }] : [];
  const y = tahun ?? g.seri('bekerja').at(-1)?.y ?? null;
  const kerja = y === null ? [] : (['bekerja', 'penganggur'] as const).flatMap((id) => g.pada(id, y) ?? []);
  return (
    <>
      <JudulHalaman judul="Bagaimana kondisi pekerjaan warga Depok?">Berapa banyak warga yang aktif di dunia kerja, dan berapa yang masih mencari pekerjaan.</JudulHalaman>
      <GridKpi ids={['tpt', 'tpak', 'tpt_pemuda']} tahun={tahun} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <KartuTren id="tpt" jabar judul="Apakah pengangguran di Depok berkurang?" deskripsi="Tingkat Pengangguran Terbuka (TPT): dari 100 orang yang siap bekerja, berapa yang belum mendapat pekerjaan." />
        <KartuBanding id="tpt" judul="Kota mana yang penganggurannya paling rendah?" deskripsi="Tingkat pengangguran terbuka pada tahun yang sama." />
        <KartuTren id="tpak" jabar judul="Berapa banyak warga yang aktif di dunia kerja?" deskripsi="Dari 100 penduduk usia 15 tahun ke atas, berapa yang bekerja atau mencari kerja (TPAK)." />
        <KartuGrafik
          judul="Apakah anak muda lebih sulit mendapat pekerjaan?" deskripsi="Tingkat pengangguran usia muda dibandingkan semua umur, pada tahun yang sama." id="tpt_pemuda" daftar={usia.map((u) => u.o)} tahun={tahun}
          insight={muda && umum ? `Pada ${muda.y}, tingkat pengangguran anak muda ${angka(muda.v / umum.v, 1)} kali tingkat pengangguran semua umur.` : undefined}
        >
          <GrafikBatang indikator={g.indikator('tpt_pemuda')} data={usia} lebarLabel={132} />
        </KartuGrafik>
      </div>
      <Bagian judul="Jumlah orang bekerja dan menganggur">
        <KartuGrafik judul="Berapa orang yang bekerja dan berapa yang menganggur?" deskripsi="Jumlah penduduk usia 15 tahun ke atas menurut status pekerjaannya." id="bekerja" daftar={kerja} tahun={tahun}>
          <GrafikBatang indikator={g.indikator('bekerja')} data={kerja.map((o) => ({ nama: g.indikator(o.i).nama, o }))} />
        </KartuGrafik>
      </Bagian>
    </>
  );
}
