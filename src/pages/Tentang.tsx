import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, CircleCheck, Download, ExternalLink, RefreshCw } from 'lucide-react';
import { Bagian, JudulHalaman } from '../components/dasar.tsx';
import { useDetail, useGudang, useKeadaanData } from '../context/DataContext.tsx';
import { unduhCsv } from '../lib/csv.ts';
import { tanggal } from '../lib/format.ts';
import type { StatusApi } from '../types/data.ts';

const PESAN: Record<StatusApi['status'], { judul: string; isi: string; baik: boolean }> = {
  'belum-dikonfigurasi': { judul: 'API BPS belum dihubungkan', isi: 'Semua angka saat ini dikutip dari tabel dan rilis resmi BPS, lengkap dengan tautannya. Setelah kunci API dipasang, data diperbarui otomatis setiap minggu.', baik: false },
  berhasil: { judul: 'API BPS terhubung', isi: 'Semua tabel berhasil diambil pada pembaruan terakhir.', baik: true },
  sebagian: { judul: 'API BPS terhubung sebagian', isi: 'Sebagian tabel berhasil diambil. Sisanya memakai data valid terakhir atau kutipan tabel resmi.', baik: true },
  gagal: { judul: 'Pembaruan terakhir dari API BPS gagal', isi: 'Dashboard tetap menampilkan data valid terakhir. Tidak ada angka pengganti yang dibuat.', baik: false },
};

export default function Tentang() {
  const g = useGudang();
  const { muatUlang } = useKeadaanData();
  const { buka } = useDetail();
  const [cari, setCari] = useState('');
  const { api, observasi, sumber } = g.data;
  const p = PESAN[api.status];
  const dariApi = observasi.filter((o) => sumber[o.s]!.jenis === 'api').length;
  const cocok = g.data.indikator.filter((i) => `${i.nama} ${i.resmi}`.toLowerCase().includes(cari.toLowerCase()));
  const Ikon = p.baik ? CircleCheck : CircleAlert;

  return (
    <>
      <JudulHalaman judul="Dari mana data ini berasal?">Seluruh angka berasal dari Badan Pusat Statistik (BPS). Angka yang belum bisa dipastikan sumber atau tahunnya tidak ditampilkan.</JudulHalaman>

      <section className="kartu p-6">
        <div className="flex gap-3">
          <Ikon className={`mt-0.5 shrink-0 ${p.baik ? 'text-baik' : 'text-buruk'}`} aria-hidden />
          <div>
            <h2 className="text-lg font-bold">{p.judul}</h2>
            <p className="mt-1 max-w-3xl leading-relaxed text-redup">{p.isi}</p>
          </div>
        </div>
        <dl className="mt-5 grid gap-x-8 gap-y-4 border-t border-garis pt-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Data terakhir diperbarui', tanggal(g.terakhirDiperbarui())],
            ['Jumlah angka', `${observasi.length} (${dariApi} dari API)`],
            ['Sumber resmi', `${Object.keys(sumber).length} tabel dan rilis`],
            ['Pemeriksaan API terakhir', api.percobaanTerakhir ? tanggal(api.percobaanTerakhir) : 'Belum pernah'],
          ].map(([a, b]) => (
            <div key={a}><dt className="text-sm text-redup">{a}</dt><dd className="mt-0.5 font-bold">{b}</dd></div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={() => unduhCsv(g, observasi, 'semua-data')} className="inline-flex items-center gap-2 rounded-lg bg-biru px-4 py-2.5 text-sm font-semibold text-white hover:bg-biru-tua"><Download size={16} aria-hidden /> Unduh semua data (CSV)</button>
          <button onClick={muatUlang} className="inline-flex items-center gap-2 rounded-lg border border-garis px-4 py-2.5 text-sm font-semibold hover:border-biru"><RefreshCw size={16} aria-hidden /> Periksa data terbaru</button>
        </div>
        {api.masalah.length > 0 && (
          <details className="mt-5 text-sm">
            <summary className="font-semibold">{api.masalah.length} catatan teknis dari pengambilan terakhir</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-redup">{api.masalah.map((m, k) => <li key={k}><b>{m.sumber}</b>: {m.pesan}</li>)}</ul>
          </details>
        )}
      </section>

      <Bagian judul="Cara membaca data ini">
        <div className="grid gap-x-10 gap-y-6 leading-relaxed md:grid-cols-2">
          {[
            ['Perubahan “poin” berbeda dari persen', 'Bila tingkat kemiskinan turun dari 2,31% menjadi 2,01%, penurunannya 0,30 poin. Untuk jumlah orang atau rupiah, perubahan ditulis dalam persen.'],
            ['Ada dua versi IPM', 'BPS memperbarui angka harapan hidup dengan hasil Long Form Sensus 2020. IPM versi baru dan versi SP2010 dipisahkan dan tidak disambung menjadi satu tren.'],
            ['Tahun yang kosong dibiarkan kosong', 'Bila data suatu tahun belum tersedia, dashboard mengatakannya. Tidak ada angka yang diperkirakan atau diisi sendiri.'],
            ['Jumlah penduduk adalah proyeksi', 'Di antara dua sensus, BPS memperkirakan jumlah penduduk. Angkanya dapat berubah ketika BPS memperbarui dasar perhitungannya.'],
          ].map(([a, b]) => <div key={a}><h3 className="font-bold">{a}</h3><p className="mt-1 text-redup">{b}</p></div>)}
        </div>
      </Bagian>

      <Bagian judul="Data untuk peta kecamatan">
        <div className="max-w-3xl space-y-3 leading-relaxed text-redup">
          <p>Angka di <Link to="/peta" className="font-semibold text-biru-tua underline underline-offset-2">Peta Kecamatan</Link> diambil dari tabel BPS Kota Depok yang memang dirinci per kecamatan. Garis batasnya dari Badan Informasi Geospasial. Keduanya dihubungkan lewat kode wilayah, dan tautan ke tabel aslinya ada di panel peta.</p>
          <p>Kemiskinan, pengangguran, PDRB, dan angka partisipasi sekolah belum tersedia per kecamatan. Angka kotanya tidak dibagi-bagi ke kecamatan.</p>
        </div>
      </Bagian>

      <Bagian judul="Data untuk Depok Analytics Lab">
        <div className="max-w-3xl space-y-3 leading-relaxed text-redup">
          <p><Link to="/lab" className="font-semibold text-biru-tua underline underline-offset-2">Depok Analytics Lab</Link> memakai angka PDRB riil yang sama dengan halaman Ekonomi, dilengkapi tahun 2010–2014 dan angka triwulanan dari API BPS. Estimasi dan prediksinya adalah hitungan model, bukan angka resmi BPS.</p>
        </div>
      </Bagian>

      <Bagian judul="Daftar indikator">
        <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari indikator, misalnya kemiskinan" aria-label="Cari indikator" className="mb-4 h-11 w-full max-w-md rounded-lg border border-garis bg-white px-4" />
        <div className="kartu overflow-x-auto" tabIndex={0} role="region" aria-label="Daftar indikator">
          <table className="w-full min-w-[44rem] text-sm">
            <thead><tr className="bg-langit-50 text-left">{['Indikator', 'Arti', 'Satuan', 'Tahun tersedia'].map((h) => <th scope="col" key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {cocok.map((i) => {
                const y = g.tahunUntuk(i.id);
                return (
                  <tr key={i.id} className="border-t border-garis align-top">
                    <td className="px-4 py-3"><button onClick={() => buka(i.id)} className="text-left font-semibold text-biru-tua underline underline-offset-2">{i.nama}</button><span className="mt-0.5 block text-redup">{i.resmi}</span></td>
                    <td className="max-w-sm px-4 py-3 text-redup">{i.definisi}</td>
                    <td className="px-4 py-3">{i.satuan}</td>
                    <td className="px-4 py-3">{y.length ? y.join(', ') : 'Belum tersedia'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!cocok.length && <p className="p-6 text-center text-redup">Tidak ada indikator yang cocok dengan “{cari}”.</p>}
        </div>
      </Bagian>

      <Bagian judul="Daftar sumber">
        <ul className="grid gap-x-10 gap-y-3 text-sm md:grid-cols-2">
          {Object.values(sumber).toSorted((a, b) => a.penerbit.localeCompare(b.penerbit)).map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer" className="font-semibold text-biru-tua underline decoration-garis underline-offset-2 hover:decoration-biru">{s.judul} <ExternalLink size={12} className="inline" aria-hidden /></a>
              <span className="block text-redup">{s.penerbit}</span>
            </li>
          ))}
        </ul>
      </Bagian>
    </>
  );
}
