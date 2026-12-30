import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { ambilBanding } from '../components/Banding.tsx';
import { KartuGrafik } from '../components/KartuGrafik.tsx';
import { Bagian, JudulHalaman } from '../components/dasar.tsx';
import { GrafikBatang } from '../charts/GrafikBatang.tsx';
import { GrafikTren } from '../charts/GrafikTren.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { teksNilai } from '../lib/format.ts';
import { DEPOK, JABAR } from '../lib/gudang.ts';
import { insightBanding, insightTren } from '../lib/insight.ts';

const INDIKATOR = ['miskin_persen', 'tpt', 'lpe', 'ipm', 'ipm_sp2010', 'penduduk', 'laju_penduduk', 'kepadatan', 'uhh', 'garis_kemiskinan', 'pdrb_adhb'];
const TABEL = ['penduduk', 'ipm_sp2010', 'miskin_persen', 'lpe', 'tpt'];

export default function Perbandingan() {
  const g = useGudang();
  const [tahun] = useTahun();
  const [id, setId] = useState('miskin_persen');
  const semua = Object.keys(g.data.wilayah);
  const lawan = semua.filter((r) => r !== DEPOK);
  const [pilih, setPilih] = useState<string[]>(lawan);
  const i = g.indikator(id);
  const wilayah = [DEPOK, ...lawan.filter((r) => pilih.includes(r))];
  const layak = wilayah.filter((r) => i.sifat === 'rasio' || r !== JABAR);
  const daftar = ambilBanding(g, id, tahun, layak).toSorted((a, b) => b.v - a.v);
  const kosong = daftar.length ? layak.filter((r) => !daftar.some((o) => o.r === r)) : [];
  const ket = [
    i.catatan,
    kosong.length ? `Belum ada data ${daftar[0]!.y} yang sebanding untuk ${kosong.map((r) => g.wilayah(r)).join(', ')}.` : '',
    i.sifat === 'jumlah' && wilayah.includes(JABAR) ? 'Jawa Barat tidak ditampilkan karena ini angka total; total satu provinsi tidak adil dibandingkan dengan satu kota.' : '',
  ].filter(Boolean).join(' ');
  // Tren hanya masuk akal untuk wilayah yang punya minimal dua tahun data.
  const seri = layak.map((r) => ({ r, nama: g.wilayah(r), data: g.seri(id, r) })).filter((s) => s.data.length > 1);
  const adaTren = seri.some((s) => s.r === DEPOK);

  return (
    <>
      <JudulHalaman judul="Depok dibandingkan daerah lain">Pilih indikator dan daerah. Semua angka dalam satu grafik berasal dari tahun dan definisi yang sama.</JudulHalaman>
      <div className="kartu grid gap-5 p-5 md:grid-cols-[minmax(0,18rem)_1fr] md:items-start">
        <label className="text-sm font-semibold">
          Indikator
          <select value={id} onChange={(e) => setId(e.target.value)} className="mt-2 block h-11 w-full rounded-lg border border-garis bg-white px-3 font-medium">
            {INDIKATOR.map((x) => <option key={x} value={x}>{g.indikator(x).nama}</option>)}
          </select>
        </label>
        <fieldset>
          <legend className="text-sm font-semibold">Bandingkan Kota Depok dengan</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {lawan.map((r) => {
              const aktif = pilih.includes(r);
              return (
                <button key={r} type="button" aria-pressed={aktif} onClick={() => setPilih(aktif ? pilih.filter((x) => x !== r) : [...pilih, r])} className={`h-11 rounded-lg border px-3.5 text-sm font-semibold transition-colors ${aktif ? 'border-biru bg-langit-50 text-biru-tua' : 'border-garis text-redup hover:border-biru'}`}>
                  {g.wilayah(r)}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <KartuGrafik judul={daftar.length ? `${i.nama}, ${daftar[0]!.y}` : i.nama} deskripsi={i.definisi} id={id} daftar={daftar} tahun={tahun} insight={insightBanding(g, i, daftar, DEPOK)} catatan={ket}>
          <GrafikBatang indikator={i} data={daftar.map((o) => ({ nama: g.wilayah(o.r), o, sorot: o.r === DEPOK }))} />
        </KartuGrafik>
        {adaTren ? (
          <KartuGrafik judul="Perkembangan dari tahun ke tahun" deskripsi="Daerah yang baru punya data satu tahun tidak digambar sebagai garis." id={id} daftar={seri.flatMap((s) => s.data)} tahun={tahun} insight={insightTren(i, g.seri(id))} catatan="">
            <GrafikTren indikator={i} seri={seri} tahunAktif={tahun} />
          </KartuGrafik>
        ) : (
          <div className="kartu grid min-h-52 place-content-center p-6 text-center text-redup">
            <ArrowLeftRight className="mx-auto mb-2" aria-hidden />
            <p className="max-w-xs text-sm">Perkembangan antar tahun belum bisa digambar karena data {i.nama.toLowerCase()} Depok baru tersedia untuk satu tahun.</p>
          </div>
        )}
      </div>

      <Bagian judul="Sekilas semua indikator utama">
        <div className="kartu overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel perbandingan">
          <table className="w-full min-w-[46rem] text-sm">
            <thead>
              <tr className="bg-langit-50 text-left">
                <th scope="col" className="px-4 py-3 font-semibold">Indikator</th>
                {wilayah.map((r) => <th scope="col" key={r} className={`px-4 py-3 text-right font-semibold ${r === DEPOK ? 'text-biru-tua' : ''}`}>{g.wilayah(r)}</th>)}
              </tr>
            </thead>
            <tbody>
              {TABEL.map((x) => {
                const k = g.indikator(x);
                const d = ambilBanding(g, x, tahun, wilayah);
                return (
                  <tr key={x} className="border-t border-garis">
                    <th scope="row" className="px-4 py-3 text-left font-semibold">
                      {k.nama}
                      <span className="block font-normal text-redup">{d[0]?.p ?? d[0]?.y ?? `Belum ada data ${tahun ?? ''}`}</span>
                    </th>
                    {wilayah.map((r) => {
                      const o = d.find((z) => z.r === r);
                      return <td key={r} className={`px-4 py-3 text-right tabular-nums ${r === DEPOK ? 'font-bold' : ''}`}>{o ? teksNilai(k, o.v) : <span className="text-redup">–</span>}</td>;
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-redup">Tanda “–” berarti data yang sebanding belum tersedia. IPM di tabel ini memakai basis SP2010 karena hanya tabel itu yang memuat semua kota dengan metode yang sama.</p>
      </Bagian>
    </>
  );
}
