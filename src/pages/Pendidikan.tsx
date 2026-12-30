import { useState } from 'react';
import { Bagian, GridKpi, JudulHalaman } from '../components/dasar.tsx';
import { KartuGrafik } from '../components/KartuGrafik.tsx';
import { KartuTren } from '../components/Tren.tsx';
import { GrafikBatang } from '../charts/GrafikBatang.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { angka } from '../lib/format.ts';

const JENJANG: Record<string, string> = { RA: 'RA (setara TK)' };
const URUTAN = ['TK', 'RA', 'SD', 'SMP', 'SMA', 'SMK'];

export default function Pendidikan() {
  const g = useGudang();
  const [tahun] = useTahun();
  const [ukuran, setUkuran] = useState<'murid' | 'sekolah' | 'guru'>('murid');
  const aps = g.rinci('aps', ['umur'], tahun).toSorted((a, b) => parseInt(a.d!.umur!) - parseInt(b.d!.umur!));
  const rls = g.rinci('rls_jk', ['jk'], tahun);
  const sekolah = g.rinci(ukuran, ['jenjang'], tahun).toSorted((a, b) => URUTAN.indexOf(a.d!.jenjang!) - URUTAN.indexOf(b.d!.jenjang!));
  const rasio = (j: string) => {
    const [m, u] = (['murid', 'guru'] as const).map((id) => g.rinci(id, ['jenjang'], tahun).find((o) => o.d!.jenjang === j)?.v);
    return m && u ? m / u : undefined;
  };
  const sd = rasio('SD');
  const turun = aps.length > 1 ? aps.slice(1).map((o, k) => ({ o, dari: aps[k]!, beda: aps[k]!.v - o.v })).sort((a, b) => b.beda - a.beda)[0]! : undefined;
  const beda = rls.length === 2 ? rls[0]!.v - rls[1]!.v : 0;

  return (
    <>
      <JudulHalaman judul="Seberapa tinggi pendidikan warga Depok?">Berapa lama warga bersekolah, berapa banyak anak yang masih bersekolah, dan ketersediaan sekolah serta guru.</JudulHalaman>
      <GridKpi ids={['rls', 'hls', 'ipm']} tahun={tahun} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <KartuGrafik
          judul="Berapa banyak anak yang masih bersekolah?" deskripsi="Dari setiap 100 anak di kelompok umur itu, berapa yang sedang bersekolah (Angka Partisipasi Sekolah, APS)." id="aps" daftar={aps} tahun={tahun}
          insight={turun ? `Hampir semua anak usia ${aps[0]!.d!.umur} bersekolah (${angka(aps[0]!.v, 2)}%). Penurunan terbesar terjadi dari usia ${turun.dari.d!.umur} ke ${turun.o.d!.umur}, yaitu dari ${angka(turun.dari.v, 2)}% menjadi ${angka(turun.o.v, 2)}%.` : undefined}
        >
          <GrafikBatang indikator={g.indikator('aps')} data={aps.map((o) => ({ nama: o.d!.umur!, o }))} lebarLabel={104} />
        </KartuGrafik>
        <KartuGrafik
          judul="Apakah laki-laki dan perempuan bersekolah sama lama?" deskripsi="Rata-rata tahun sekolah orang dewasa (25 tahun ke atas)." id="rls_jk" daftar={rls} tahun={tahun}
          insight={beda ? `${beda > 0 ? 'Laki-laki' : 'Perempuan'} dewasa di Depok bersekolah rata-rata ${angka(Math.abs(beda), 2)} tahun lebih lama. Sebagai patokan, 12 tahun setara tamat SMA.` : undefined}
        >
          <GrafikBatang indikator={g.indikator('rls_jk')} data={rls.map((o) => ({ nama: o.d!.jk!, o }))} lebarLabel={92} />
        </KartuGrafik>
        <KartuTren id="rls" judul="Berapa lama orang dewasa di Depok bersekolah?" deskripsi="Rata-rata lama sekolah penduduk 25 tahun ke atas." />
        <KartuTren id="hls" jabar judul="Berapa lama anak Depok diperkirakan bersekolah?" deskripsi="Harapan lama sekolah untuk anak usia 7 tahun ke atas." />
      </div>

      <Bagian judul="Sekolah, guru, dan murid">
        <div role="group" aria-label="Pilih ukuran" className="mb-4 flex flex-wrap gap-2">
          {(['murid', 'sekolah', 'guru'] as const).map((u) => (
            <button key={u} aria-pressed={u === ukuran} onClick={() => setUkuran(u)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${u === ukuran ? 'border-navy-900 bg-navy-900 text-white' : 'border-garis bg-white text-redup hover:border-biru'}`}>
              {g.indikator(u).nama}
            </button>
          ))}
        </div>
        <KartuGrafik
          judul={`${g.indikator(ukuran).nama} menurut jenjang`} deskripsi="Sekolah negeri dan swasta di bawah kementerian pendidikan. RA berada di bawah Kementerian Agama." id={ukuran} daftar={sekolah} tahun={tahun}
          insight={sd ? `Di jenjang SD, satu guru rata-rata mengajar sekitar ${angka(sd)} murid.` : undefined}
          catatan="Madrasah (MI, MTs, MA) tidak termasuk dalam angka SD, SMP, dan SMA."
        >
          <GrafikBatang indikator={g.indikator(ukuran)} data={sekolah.map((o) => ({ nama: JENJANG[o.d!.jenjang!] ?? o.d!.jenjang!, o }))} lebarLabel={112} />
        </KartuGrafik>
      </Bagian>

      <Bagian judul="Kesesuaian umur dan jenjang sekolah">
        <div className="grid gap-6 lg:grid-cols-2">
          {(['apm', 'apk'] as const).map((id) => {
            const d = g.rinci(id, ['jenjang'], tahun);
            return (
              <KartuGrafik key={id} judul={id === 'apm' ? 'Berapa anak yang bersekolah sesuai kelompok usianya? (APM)' : 'Berapa banyak murid dibanding penduduk usia sekolah? (APK)'} deskripsi={g.indikator(id).definisi} id={id} daftar={d} tahun={tahun}>
                <GrafikBatang indikator={g.indikator(id)} data={d.map((o) => ({ nama: o.d!.jenjang!, o }))} />
              </KartuGrafik>
            );
          })}
        </div>
      </Bagian>
    </>
  );
}
