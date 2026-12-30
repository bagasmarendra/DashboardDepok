import { Bagian, GridKpi, JudulHalaman } from '../components/dasar.tsx';
import { KartuBanding } from '../components/Banding.tsx';
import { KartuGrafik } from '../components/KartuGrafik.tsx';
import { KartuTren } from '../components/Tren.tsx';
import { GrafikDonat } from '../charts/GrafikDonat.tsx';
import { PetaKecamatan } from '../charts/PetaKecamatan.tsx';
import { Piramida } from '../charts/Piramida.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { angka, teksNilai } from '../lib/format.ts';
import { JK } from '../lib/warna.ts';
import type { Observasi } from '../types/data.ts';

function insightUmur(d: Observasi[]): string | undefined {
  if (!d.length) return;
  const total = d.reduce((n, o) => n + o.v, 0);
  const jml = (f: (u: number) => boolean) => d.filter((o) => f(parseInt(o.d!.umur!))).reduce((n, o) => n + o.v, 0);
  const produktif = jml((u) => u >= 15 && u < 65);
  const persen = (v: number) => `${angka((v / total) * 100, 1)}%`;
  const beban = ((total - produktif) / produktif) * 100;
  return `${persen(produktif)} penduduk Depok berada di usia produktif (15–64 tahun), ${persen(jml((u) => u < 15))} anak-anak (0–14 tahun), dan ${persen(jml((u) => u >= 65))} lansia (65 tahun ke atas). Artinya, setiap 100 orang usia produktif menanggung sekitar ${angka(beban)} orang di luar usia produktif.`;
}

export default function Demografi() {
  const g = useGudang();
  const [tahun] = useTahun();
  const jk = g.rinci('penduduk_jk', ['jk'], tahun);
  const umur = g.rinci('penduduk_umur', ['umur', 'jk'], tahun);
  const kec = g.rinci('penduduk_kecamatan', ['kecamatan'], tahun).toSorted((a, b) => b.v - a.v);
  const iPenduduk = g.indikator('penduduk');
  const iKec = g.indikator('penduduk_kecamatan');
  const totalJk = jk.reduce((n, o) => n + o.v, 0);
  const totalKec = kec.reduce((n, o) => n + o.v, 0);

  return (
    <>
      <JudulHalaman judul="Siapa saja yang tinggal di Depok?">Jumlah penduduk, seberapa cepat bertambah, dan bagaimana sebarannya menurut umur, jenis kelamin, dan kecamatan.</JudulHalaman>
      <GridKpi ids={['penduduk', 'laju_penduduk', 'kepadatan', 'rasio_jk']} tahun={tahun} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <KartuTren id="penduduk" judul="Berapa banyak penduduk Depok dari tahun ke tahun?" deskripsi="Jumlah orang yang tinggal di Kota Depok menurut proyeksi BPS." />
        <KartuGrafik
          judul="Lebih banyak laki-laki atau perempuan?" deskripsi="Pembagian penduduk Depok menurut jenis kelamin." id="penduduk_jk" daftar={jk} tahun={tahun}
          insight={jk.length === 2 ? `Penduduk ${jk[0]!.v > jk[1]!.v ? 'laki-laki' : 'perempuan'} lebih banyak ${angka(Math.abs(jk[0]!.v - jk[1]!.v))} orang, sehingga jumlah keduanya ${Math.abs(jk[0]!.v - jk[1]!.v) / totalJk < 0.02 ? 'hampir seimbang' : 'cukup berbeda'}.` : undefined}
        >
          <GrafikDonat indikator={iPenduduk} tengah={angka(totalJk)} ket="total penduduk" data={jk.map((o) => ({ nama: o.d!.jk!, v: o.v, warna: JK[o.d!.jk as keyof typeof JK] }))} />
        </KartuGrafik>
      </div>

      <Bagian judul="Sebaran menurut umur dan wilayah">
        <div className="grid gap-6 lg:grid-cols-2">
          <KartuGrafik judul="Kelompok umur mana yang paling banyak?" deskripsi="Piramida penduduk: makin panjang batangnya, makin banyak orang di kelompok umur itu." id="penduduk_umur" daftar={umur} tahun={tahun} insight={insightUmur(umur)}>
            <Piramida data={umur} />
          </KartuGrafik>
          <KartuGrafik
            judul="Kecamatan mana yang paling banyak penduduknya?" deskripsi="Jumlah penduduk di 11 kecamatan. Makin gelap warnanya, makin banyak penduduknya." id="penduduk_kecamatan" daftar={kec} tahun={tahun}
            insight={kec.length ? `Pada ${kec[0]!.y}, penduduk terbanyak ada di ${kec[0]!.d!.kecamatan} (${teksNilai(iKec, kec[0]!.v)} atau ${angka((kec[0]!.v / totalKec) * 100, 1)}% dari seluruh kota) dan paling sedikit di ${kec.at(-1)!.d!.kecamatan} (${teksNilai(iKec, kec.at(-1)!.v)}).` : undefined}
          >
            <PetaKecamatan indikator={iKec} data={kec} />
          </KartuGrafik>
        </div>
      </Bagian>

      <Bagian judul="Dibandingkan kota lain">
        <div className="grid gap-6 lg:grid-cols-2">
          <KartuBanding id="penduduk" judul="Seberapa besar Depok dibanding kota lain?" deskripsi="Jumlah penduduk pada tahun yang sama." />
          <KartuBanding id="kepadatan" judul="Kota mana yang paling padat?" deskripsi="Rata-rata orang yang tinggal di setiap satu kilometer persegi." />
        </div>
      </Bagian>
    </>
  );
}
