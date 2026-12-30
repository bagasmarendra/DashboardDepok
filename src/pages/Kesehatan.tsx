import { Bagian, GridKpi, JudulHalaman } from '../components/dasar.tsx';
import { KartuBanding } from '../components/Banding.tsx';
import { KartuGrafik } from '../components/KartuGrafik.tsx';
import { KartuTren } from '../components/Tren.tsx';
import { GrafikBatang } from '../charts/GrafikBatang.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { angka } from '../lib/format.ts';

export default function Kesehatan() {
  const g = useGudang();
  const [tahun] = useTahun();
  const nakes = g.rinci('nakes', ['profesi'], tahun).toSorted((a, b) => b.v - a.v);
  const kartu = (id: string, judul: string, deskripsi: string) => {
    const d = g.rinci(id, ['kecamatan'], tahun).toSorted((a, b) => b.v - a.v);
    const ada = d.filter((o) => o.v > 0);
    return (
      <KartuGrafik
        judul={judul} deskripsi={deskripsi} id={id} daftar={d} tahun={tahun}
        insight={d.length ? `Pada ${d[0]!.y} ada ${d.reduce((n, o) => n + o.v, 0)} unit yang tersebar di ${ada.length} dari ${d.length} kecamatan, terbanyak di ${d[0]!.d!.kecamatan} (${d[0]!.v} unit).` : undefined}
        catatan={d.length > ada.length ? 'Kecamatan yang tidak memiliki fasilitas ini tidak digambar, tetapi tetap ada di tabel.' : undefined}
      >
        <GrafikBatang indikator={g.indikator(id)} data={ada.map((o) => ({ nama: o.d!.kecamatan!, o }))} lebarLabel={104} />
      </KartuGrafik>
    );
  };
  return (
    <>
      <JudulHalaman judul="Seberapa sehat warga Depok?">Berapa lama warga diperkirakan hidup, serta ketersediaan rumah sakit, puskesmas, dan tenaga kesehatan.</JudulHalaman>
      <GridKpi ids={['uhh', 'rs_umum', 'rs_khusus', 'puskesmas']} tahun={tahun} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <KartuTren id="uhh" jabar judul="Apakah warga Depok hidup lebih lama?" deskripsi="Perkiraan rata-rata umur yang akan dicapai bayi yang baru lahir." />
        <KartuBanding id="uhh" judul="Bagaimana dibanding kota lain?" deskripsi="Umur harapan hidup saat lahir pada tahun yang sama." />
      </div>
      <Bagian judul="Fasilitas dan tenaga kesehatan">
        <div className="grid gap-6 lg:grid-cols-2">
          {kartu('rs_khusus', 'Di mana saja rumah sakit khusus berada?', 'Jumlah rumah sakit khusus di setiap kecamatan.')}
          {kartu('puskesmas', 'Di mana saja puskesmas berada?', 'Jumlah puskesmas di setiap kecamatan.')}
          <KartuGrafik
            judul="Berapa banyak tenaga kesehatan di Depok?" deskripsi="Jumlah tenaga kesehatan menurut profesinya." id="nakes" daftar={nakes} tahun={tahun}
            insight={nakes.length ? `Pada ${nakes[0]!.y}, profesi terbanyak adalah ${nakes[0]!.d!.profesi!.toLowerCase()} (${angka(nakes[0]!.v)} orang).` : undefined}
          >
            <GrafikBatang indikator={g.indikator('nakes')} data={nakes.map((o) => ({ nama: o.d!.profesi!, o }))} lebarLabel={150} />
          </KartuGrafik>
          <KartuTren id="rs_umum" judul="Berapa banyak rumah sakit umum di Depok?" deskripsi="Jumlah rumah sakit yang melayani berbagai jenis penyakit." />
        </div>
      </Bagian>
    </>
  );
}
