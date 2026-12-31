import { Link } from 'react-router-dom';
import { ArrowRight, FlaskConical } from 'lucide-react';
import { Bagian, GridKpi, JudulHalaman } from '../components/dasar.tsx';
import { KartuBanding } from '../components/Banding.tsx';
import { KartuGrafik } from '../components/KartuGrafik.tsx';
import { KartuTren } from '../components/Tren.tsx';
import { GrafikBatang } from '../charts/GrafikBatang.tsx';
import { GrafikDonat } from '../charts/GrafikDonat.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { angka, teksNilai, tampil } from '../lib/format.ts';
import { DONAT } from '../lib/warna.ts';

export default function Ekonomi() {
  const g = useGudang();
  const [tahun] = useTahun();
  const i = g.indikator('pdrb_sektor');
  const sektor = g.rinci('pdrb_sektor', ['sektor'], tahun).toSorted((a, b) => b.v - a.v);
  const total = sektor.reduce((n, o) => n + o.v, 0);
  const porsi = (v: number) => (v / total) * 100;
  const atas = sektor.slice(0, 5);
  const tiga = sektor.slice(0, 3);
  const nama = tiga.map((o) => o.d!.sektor!.toLowerCase());

  return (
    <>
      <JudulHalaman judul="Bagaimana kondisi ekonomi Depok?">Seberapa besar ekonominya, seberapa cepat tumbuh, dan bidang usaha apa yang menjadi penggeraknya.</JudulHalaman>
      <GridKpi ids={['pdrb_adhb', 'lpe', 'pdrb_kapita_adhk', 'inflasi']} tahun={tahun} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <KartuTren id="lpe" jabar judul="Seberapa cepat perekonomian Kota Depok berkembang?" deskripsi="Pertumbuhan ekonomi dibandingkan tahun sebelumnya (laju pertumbuhan PDRB)." />
        <KartuBanding id="lpe" judul="Kota mana yang tumbuh paling cepat?" deskripsi="Pertumbuhan ekonomi kota-kota pembanding pada tahun yang sama." />
      </div>

      <Link to="/lab" className="group mt-6 flex items-center gap-4 rounded-2xl bg-navy-950 p-5 text-white transition-colors hover:bg-navy-900 sm:px-6">
        <FlaskConical size={24} className="shrink-0 text-belimbing" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-bold sm:text-lg">Ke mana arah ekonomi Depok?</span>
          <span className="block text-sm leading-relaxed text-langit-100">Depok Analytics Lab memakai regresi untuk membaca polanya sejak 2010 dan memprediksi tahun-tahun berikutnya.</span>
        </span>
        <ArrowRight size={20} className="shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
      </Link>

      <Bagian judul="Ukuran dan penggerak ekonomi">
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">
          <KartuBanding id="pdrb_adhb" judul="Seberapa besar ekonomi Depok dibanding kota lain?" deskripsi="Total nilai barang dan jasa yang dihasilkan setiap kota dalam setahun (PDRB harga berlaku)." />
          <KartuTren id="pdrb_adhk" judul="Bagaimana ukuran ekonomi Depok tanpa pengaruh kenaikan harga?" deskripsi="PDRB dengan harga tetap tahun 2010." />
          <KartuGrafik
            judul="Dari mana ekonomi Depok berasal?" deskripsi="Porsi lima lapangan usaha terbesar terhadap seluruh ekonomi kota." id="pdrb_sektor" daftar={sektor} tahun={tahun}
            insight={sektor.length ? `Tiga bidang usaha terbesar, yaitu ${nama[0]}, ${nama[1]}, serta ${nama[2]}, menyumbang ${angka(porsi(tiga.reduce((n, o) => n + o.v, 0)), 1)}% ekonomi Depok pada ${sektor[0]!.y}.` : undefined}
          >
            {total > 0 && (
              <GrafikDonat
                indikator={i} tengah={tampil(i, total).angka} ket={`${tampil(i, total).satuan}, harga 2010`}
                data={[...atas.map((o, k) => ({ nama: o.d!.sektor!, v: o.v, warna: DONAT[k]! })), { nama: `${sektor.length - 5} bidang usaha lain`, v: sektor.slice(5).reduce((n, o) => n + o.v, 0), warna: DONAT[5]! }]}
              />
            )}
          </KartuGrafik>
          </div>
          <KartuGrafik
            judul="Berapa sumbangan setiap bidang usaha?" deskripsi="Nilai yang dihasilkan masing-masing lapangan usaha, dari yang terbesar." id="pdrb_sektor" daftar={sektor} tahun={tahun}
            insight={sektor.length ? `${sektor[0]!.d!.sektor} menghasilkan ${teksNilai(i, sektor[0]!.v)}, sekitar ${angka(sektor[0]!.v / sektor.find((o) => o.d!.sektor!.startsWith('Pertanian'))!.v)} kali nilai pertanian.` : undefined}
          >
            <GrafikBatang indikator={i} lebarLabel={168} data={sektor.map((o) => ({ nama: o.d!.sektor!, o, keterangan: `${angka(porsi(o.v), 1)}% dari total` }))} />
          </KartuGrafik>
        </div>
      </Bagian>
    </>
  );
}
