import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { JudulHalaman } from '../components/dasar.tsx';
import { KartuTren } from '../components/Tren.tsx';
import { TabelData } from '../components/TabelData.tsx';
import { BarisTooltip, KotakTooltip, Legenda } from '../charts/bagian.tsx';
import { useGudang } from '../context/DataContext.tsx';
import { unduhCsv } from '../lib/csv.ts';
import { angka, teksNilai } from '../lib/format.ts';
import { DONAT, GARIS, SUMBU } from '../lib/warna.ts';

const MAKS = 4;

export default function Jelajah() {
  const g = useGudang();
  const calon = g.data.indikator.filter((i) => g.sebanding(i.id).length > 1);
  const [pilih, setPilih] = useState<string[]>(['miskin_persen', 'tpt']);
  const [mode, setMode] = useState<'pisah' | 'indeks'>('pisah');
  const seri = pilih.map((id) => ({ i: g.indikator(id), data: g.sebanding(id) }));
  const bersama = seri.length ? seri[0]!.data.map((o) => o.y).filter((y) => seri.every((s) => s.data.some((o) => o.y === y))) : [];
  const dasar = bersama[0];
  const nilai = (k: number, y: number) => seri[k]!.data.find((o) => o.y === y)!.v;
  const baris = bersama.map((y) => ({ y, ...Object.fromEntries(seri.map((s, k) => [s.i.id, (nilai(k, y) / nilai(k, dasar!)) * 100])) }));
  const warna = (id: string) => DONAT[calon.findIndex((c) => c.id === id) % 5]!;
  // Warna melekat pada indikator; bila dua pilihan kebetulan sama, pakai urutan pilihan.
  const unik = new Set(pilih.map(warna)).size === pilih.length;
  const w = (id: string) => (unik ? warna(id) : DONAT[pilih.indexOf(id)]!);
  const semua = seri.flatMap((s) => s.data);

  return (
    <>
      <JudulHalaman judul="Bandingkan beberapa indikator">Pilih dua sampai empat indikator Kota Depok untuk melihat apakah perubahannya terjadi bersamaan.</JudulHalaman>
      <div className="kartu p-5">
        <fieldset>
          <legend className="text-sm font-semibold">Indikator ({pilih.length} dari {MAKS} dipilih)</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {calon.map((i) => {
              const aktif = pilih.includes(i.id);
              const kunci = (!aktif && pilih.length >= MAKS) || (aktif && pilih.length <= 2);
              return (
                <button key={i.id} type="button" aria-pressed={aktif} disabled={kunci} onClick={() => setPilih(aktif ? pilih.filter((x) => x !== i.id) : [...pilih, i.id])} className={`rounded-lg border px-3.5 py-2.5 text-sm font-semibold transition-colors ${aktif ? 'border-biru bg-langit-50 text-biru-tua' : 'border-garis text-redup enabled:hover:border-biru disabled:opacity-45'}`}>
                  {i.nama}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div role="group" aria-label="Cara menampilkan" className="mt-5 flex flex-wrap gap-2 border-t border-garis pt-4">
          {([['pisah', 'Grafik berdampingan'], ['indeks', 'Satu grafik, titik awal disamakan']] as const).map(([m, n]) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${mode === m ? 'border-navy-900 bg-navy-900 text-white' : 'border-garis text-redup hover:border-biru'}`}>{n}</button>
          ))}
        </div>
      </div>

      {mode === 'pisah' ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">{pilih.map((id) => <KartuTren key={id} id={id} judul={g.indikator(id).nama} deskripsi={g.indikator(id).definisi} />)}</div>
      ) : (
        <article className="kartu mt-6 p-5 sm:p-6">
          <h2 className="text-lg font-bold">Perubahan relatif sejak {dasar ?? 'tahun awal'}</h2>
          <p className="mt-1 mb-5 text-sm text-redup">Nilai tahun awal disamakan menjadi 100. Angka 110 berarti naik 10% dari titik awal, angka 90 berarti turun 10%.</p>
          {bersama.length < 2 ? (
            <p className="rounded-xl bg-langit-50 p-6 text-center">Indikator yang dipilih belum punya dua tahun data yang sama. Coba pilihan lain atau gunakan grafik berdampingan.</p>
          ) : (
            <>
              <Legenda bentuk="garis" item={seri.map((s) => ({ nama: s.i.nama, warna: w(s.i.id) }))} />
              <div className="h-80" role="img" aria-label="Grafik indeks perubahan relatif. Angka asli ada di tabel.">
                <ResponsiveContainer>
                  <LineChart data={baris} margin={{ top: 12, right: 24, bottom: 4, left: 4 }}>
                    <CartesianGrid vertical={false} stroke={GARIS} />
                    <XAxis dataKey="y" type="number" domain={['dataMin', 'dataMax']} ticks={bersama} tick={SUMBU} tickLine={false} axisLine={{ stroke: '#b9c7d6' }} padding={{ left: 16, right: 16 }} />
                    <YAxis tick={SUMBU} tickLine={false} axisLine={false} width={44} domain={['auto', 'auto']} tickFormatter={(v: number) => angka(v)} />
                    <ReferenceLine y={100} stroke="#52647a" strokeDasharray="6 4" />
                    <Tooltip
                      cursor={{ stroke: '#8fa3b8' }}
                      content={({ active, label }) => active && (
                        <KotakTooltip judul={String(label)}>
                          {seri.map((s, k) => <BarisTooltip key={s.i.id} warna={w(s.i.id)} nilai={angka((nilai(k, Number(label)) / nilai(k, dasar!)) * 100, 1)} nama={`${s.i.nama} (${teksNilai(s.i, nilai(k, Number(label)))})`} />)}
                        </KotakTooltip>
                      )}
                    />
                    {seri.map((s) => <Line key={s.i.id} dataKey={s.i.id} stroke={w(s.i.id)} strokeWidth={2} dot={{ r: 4.5, fill: w(s.i.id), stroke: '#fff', strokeWidth: 2 }} animationDuration={450} />)}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-4 rounded-xl bg-langit-50 px-4 py-3 text-sm leading-relaxed">
                Dari {dasar} ke {bersama.at(-1)}: {seri.map((s, k) => {
                  const r = (nilai(k, bersama.at(-1)!) / nilai(k, dasar!) - 1) * 100;
                  return `${s.i.nama.toLowerCase()} ${Math.abs(r) < 0.05 ? 'tetap' : `${r > 0 ? 'naik' : 'turun'} ${angka(Math.abs(r), 1)}%`}`;
                }).join('; ')}. Perubahan yang terjadi bersamaan belum tentu saling menyebabkan.
              </p>
            </>
          )}
          <div className="mt-5 mb-2 flex items-center justify-between"><h3 className="font-bold">Angka asli</h3><button className="tombol" onClick={() => unduhCsv(g, semua, 'perbandingan-indikator')}><Download size={15} aria-hidden /> Unduh CSV</button></div>
          <TabelData daftar={semua} />
        </article>
      )}
    </>
  );
}
