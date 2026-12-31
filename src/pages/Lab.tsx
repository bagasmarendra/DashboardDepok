import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Check, CircleAlert, Download, RefreshCw, TriangleAlert } from 'lucide-react';
import { GrafikRegresi } from '../charts/GrafikRegresi.tsx';
import { GrafikSisa } from '../charts/GrafikSisa.tsx';
import { Persamaan } from '../components/lab/Persamaan.tsx';
import { sel, simpanCsv } from '../lib/csv.ts';
import { angka, tanggal } from '../lib/format.ts';
import type { Gudang } from '../lib/gudang.ts';
import { antara, arti, asumsi, kecocokan, keterbatasan, kesimpulan, koefisien, lajuAkhir, pakaiPatahan, pct, peringatan, ringkasUji, rp, teksR2, ujiTriwulan, type UjiTriwulan } from '../lib/narasi.ts';
import { mapeSatuGaris, MIN_TITIK, modelkan, patahTerbaik, TAHUN_PATAH, ujiRamalan, type Model, type Titik } from '../lib/regresi.ts';
import { usePilihan } from '../lib/usePilihan.ts';
import { muatLab } from '../services/lab.ts';
import type { Observasi } from '../types/data.ts';

/** Jangkauan prediksi dari tahun terakhir yang dipakai; diperpanjang bila masih ada angka BPS untuk dibandingkan. */
const JANGKAUAN = 5;

export default function Lab() {
  const [g, setG] = useState<Gudang | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const muat = useCallback(() => {
    setGalat(null);
    muatLab().then(setG, (e: Error) => setGalat(e.message));
  }, []);
  useEffect(muat, [muat]);

  if (galat)
    return (
      <div role="alert" className="mx-auto max-w-lg px-6 py-24 text-center">
        <CircleAlert className="mx-auto text-buruk" size={36} aria-hidden />
        <h1 className="mt-4 text-xl font-bold">Analisis gagal dimuat</h1>
        <p className="mt-2 text-redup">{galat} Halaman lain tetap bisa dibuka.</p>
        <button onClick={muat} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-biru px-4 py-2.5 font-semibold text-white hover:bg-biru-tua"><RefreshCw size={16} aria-hidden /> Coba lagi</button>
      </div>
    );
  if (!g) return <div role="status" className="grid min-h-dvh animate-pulse place-items-center bg-navy-950"><p className="font-semibold text-langit-100">Memuat data analisis…</p></div>;
  if (g.seri('pdrb_adhk').length < MIN_TITIK)
    return <p className="px-6 py-24 text-center text-redup">Data PDRB riil yang diambil dari API BPS belum cukup untuk dianalisis.</p>;
  return <Isi g={g} />;
}

const Pilih = ({ label, nilai, daftar, onUbah }: { label: string; nilai: number; daftar: number[]; onUbah: (y: number) => void }) => (
  <label className="flex items-center gap-2 text-sm text-langit-100">
    {label}
    <select value={nilai} onChange={(e) => onUbah(Number(e.target.value))} className="h-10 rounded-lg border border-[#3a5a85] bg-navy-900 px-3 font-bold text-white">
      {daftar.map((y) => <option key={y}>{y}</option>)}
    </select>
  </label>
);

const tombolGelap = (aktif: boolean) => `h-10 rounded-lg border px-3 text-sm font-semibold tabular-nums transition-colors ${aktif ? 'border-white bg-white text-navy-900' : 'border-[#3a5a85] text-langit-100 hover:border-langit hover:text-white'}`;

function Isi({ g }: { g: Gudang }) {
  const [p, atur] = usePilihan('/lab');
  const deret = g.seri('pdrb_adhk');
  const semua = useMemo<Titik[]>(() => deret.map((o) => ({ y: o.y, v: o.v / 1000 })), [deret]);
  const tahun = semua.map((t) => t.y);
  const [pertama, terakhir] = [tahun[0]!, tahun.at(-1)!];
  const banyak = (a: number, z: number) => tahun.filter((y) => y >= a && y <= z).length;

  // Pilihan dari alamat halaman dirapikan: tahun yang tidak ada atau rentang yang terlalu pendek kembali ke semua data.
  const minta = [Number(p.get('dari')) || pertama, Number(p.get('sampai')) || terakhir] as const;
  const sah = tahun.includes(minta[0]) && tahun.includes(minta[1]) && banyak(...minta) >= MIN_TITIK;
  const [dari, sampai] = sah ? minta : [pertama, terakhir];
  const batas = Math.max(sampai + JANGKAUAN, terakhir);
  const pilihanTarget = Array.from({ length: batas - sampai }, (_, k) => sampai + 1 + k);
  const mintaTarget = Number(p.get('ramal'));
  const target = pilihanTarget.includes(mintaTarget) ? mintaTarget : batas;

  const m = useMemo(() => modelkan(semua.filter((t) => t.y >= dari && t.y <= sampai)), [semua, dari, sampai]);
  const uji = useMemo(() => ujiRamalan(m), [m]);
  const triwulan = useMemo(() => g.semuaRinci('pdrb_adhk_triwulan', ['triwulan']).map((o) => ({ y: o.y, t: o.d!.triwulan!, v: o.v / 1000 })), [g]);
  const tw = useMemo(() => (sampai === terakhir ? ujiTriwulan(m, triwulan) : null), [m, triwulan, sampai, terakhir]);
  const patah = pakaiPatahan(m);
  const ramal = m.prediksi(target);
  const nyata = semua.find((t) => t.y === target)?.v;
  const awas = peringatan(m);

  const rentang = (a: number, z: number) => atur({ dari: a === pertama ? null : String(a), sampai: z === terakhir ? null : String(z), ramal: null });
  const cepat = [
    { nama: 'Semua data', a: pertama, z: terakhir },
    { nama: `Sebelum ${TAHUN_PATAH}`, a: pertama, z: TAHUN_PATAH - 1 },
    { nama: `Sejak ${TAHUN_PATAH}`, a: TAHUN_PATAH, z: terakhir },
  ].filter((x) => banyak(x.a, x.z) >= MIN_TITIK);

  return (
    <>
      <div className="bg-navy-950 text-white">
        <div className="mx-auto max-w-[90rem] px-4 sm:px-6 lg:px-10">
          <header className="grid gap-x-12 gap-y-5 pt-8 pb-8 lg:pt-12 xl:grid-cols-[1fr_minmax(0,26rem)] xl:items-end">
            <div>
              <h1 className="text-[2rem] leading-none font-extrabold tracking-tight sm:text-5xl">Depok Analytics Lab</h1>
              <p className="mt-3 text-lg font-semibold text-belimbing" lang="en">Turning Data Into Insights.</p>
            </div>
            <p className="leading-relaxed text-langit-100">Satu analisis regresi untuk satu pertanyaan: ke mana arah ekonomi Depok? Ukurannya PDRB riil, yaitu nilai semua barang dan jasa yang dihasilkan kota dalam setahun tanpa pengaruh kenaikan harga.</p>
          </header>

          <div role="group" aria-label="Pengaturan analisis" className="flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-navy-700 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <Pilih label="Data dari" nilai={dari} daftar={tahun.filter((y) => banyak(y, sampai) >= MIN_TITIK)} onUbah={(y) => rentang(y, sampai)} />
              <Pilih label="sampai" nilai={sampai} daftar={tahun.filter((y) => banyak(dari, y) >= MIN_TITIK)} onUbah={(y) => rentang(dari, y)} />
            </div>
            <div className="flex flex-wrap gap-2">
              {cepat.map((x) => <button key={x.nama} aria-pressed={x.a === dari && x.z === sampai} onClick={() => rentang(x.a, x.z)} className={tombolGelap(x.a === dari && x.z === sampai)}>{x.nama}</button>)}
            </div>
          </div>

          <div aria-live="polite">
            <h2 className="mt-9 max-w-4xl text-2xl leading-tight font-extrabold tracking-tight sm:text-[2.1rem]" id="kesimpulan">{kesimpulan(m)}</h2>
            {awas && <p role="note" className="mt-4 flex max-w-3xl items-start gap-2.5 rounded-lg bg-navy-800 p-4 text-sm leading-relaxed text-white"><TriangleAlert size={18} className="mt-0.5 shrink-0 text-belimbing" aria-hidden />{awas}</p>}
          </div>

          <div className="mt-8 grid gap-x-10 gap-y-8 pb-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0"><GrafikRegresi model={m} semua={semua} batas={batas} target={target} onPilih={(y) => atur({ ramal: String(y) })} /></div>
            <aside aria-label="Hasil analisis" className="grid content-start gap-x-10 gap-y-6 md:grid-cols-2 xl:grid-cols-1">
              <div>
                <h3 className="text-sm font-semibold text-langit">Prediksi untuk tahun</h3>
                <div className="mt-2 grid max-w-sm grid-cols-5 gap-1.5">
                  {pilihanTarget.map((y) => <button key={y} aria-pressed={y === target} onClick={() => atur({ ramal: String(y) })} className={`${tombolGelap(y === target)} !px-0`}>{y}</button>)}
                </div>
                <p className="mt-5 text-[2.6rem] leading-none font-extrabold tracking-tight" id="hasil-prediksi">Rp{angka(ramal.nilai, 1)}<span className="ml-2 text-lg font-bold">triliun</span></p>
                <p className="mt-2.5 text-sm leading-relaxed text-langit-100">
                  Rentang 95%: {antara(ramal, (v) => angka(v, 1))} triliun.{' '}
                  {nyata === undefined ? 'Ini prediksi model, bukan angka resmi BPS.' : `BPS mencatat ${rp(nyata)}, jadi model meleset ${pct(Math.abs(ramal.nilai / nyata - 1) * 100, 1)}.`}
                </p>
              </div>
              <dl className="divide-y divide-navy-700 border-y border-navy-700">
                <Kpi nama={patah ? `Laju tren sejak ${TAHUN_PATAH}` : 'Laju tren'} nilai={pct(lajuAkhir(m).nilai)} ket={`per tahun, rentang ${antara(lajuAkhir(m), (v) => pct(v))}`} />
                <Kpi nama="R²" nilai={teksR2(m.r2)} ket="bagian naik-turun data yang dijelaskan model; 1 berarti sempurna" />
                <Kpi nama="Rata-rata selisih model" nilai={pct(m.mape)} ket={`terhadap ${m.titik.length} angka tahunan BPS`} />
              </dl>
            </aside>
          </div>
          <Persamaan model={m} />
        </div>
      </div>

      <div className="bg-white">
        <div className="mx-auto max-w-[90rem] px-4 pb-20 sm:px-6 lg:px-10">
          {tw && <DataBaru tw={tw} />}
          <Tanya judul="Apa arti hasil analisis ini?">{arti(m, target, ramal).map((t) => <p key={t}>{t}</p>)}</Tanya>
          <Tanya judul="Bagaimana membaca grafiknya?">
            <p>Setiap titik putih adalah angka BPS untuk satu tahun. Garis biru adalah pola yang ditemukan model. Makin rapat titik ke garis, makin cocok modelnya.</p>
            <p>Garis kuning putus-putus adalah prediksi, dan pita di sekitarnya adalah rentang yang masih masuk akal menurut model. Pita melebar karena masa yang lebih jauh lebih sulit ditebak. Klik tahun prediksi di grafik untuk melihat nilainya.</p>
            {patah && <p>Garis biru terputus pada {TAHUN_PATAH} karena model memang dibuat boleh turun dan berganti kemiringan di tahun itu.</p>}
          </Tanya>
          <Tanya judul="Apa arti setiap koefisien?">
            <p>Koefisien adalah angka di dalam persamaan. Rentang 95% menunjukkan seberapa pasti nilainya. Nilai p yang kecil (di bawah 0,05) berarti pengaruhnya sulit dianggap kebetulan.</p>
            <TabelKoefisien m={m} />
          </Tanya>
          <Tanya judul="Seberapa baik model menggambarkan data?">
            {kecocokan(m, patah ? mapeSatuGaris(m.titik) : null).map((t) => <p key={t}>{t}</p>)}
            <div className="grid max-w-none gap-x-12 gap-y-10 pt-4 xl:grid-cols-2">
              <GrafikSisa model={m} />
              <div>
                <h3 className="font-bold">Uji ramalan: menebak {m.akhir} tanpa melihat datanya</h3>
                {uji.length ? (
                  <>
                    <table className="mt-3 w-full text-sm tabular-nums" id="uji-ramalan">
                      <thead><tr className="border-b border-garis text-left text-redup"><th className="py-2 pr-3 font-semibold">Model belajar sampai</th><th className="py-2 pr-3 text-right font-semibold">Ramalan {m.akhir}</th><th className="py-2 text-right font-semibold">Meleset</th></tr></thead>
                      <tbody>{uji.map((u) => <tr key={u.sampai} className="border-b border-garis"><td className="py-2.5 pr-3">{u.sampai}</td><td className="py-2.5 pr-3 text-right font-bold">{rp(u.ramal.nilai)}</td><td className="py-2.5 text-right font-bold">{u.persen > 0 ? '+' : '−'}{pct(Math.abs(u.persen), 1)}</td></tr>)}</tbody>
                    </table>
                    <p className="mt-3 text-sm leading-relaxed text-redup">Angka BPS {m.akhir} adalah {rp(uji[0]!.nyata)}. {ringkasUji(uji)} {uji.filter((u) => u.masuk).length} dari {uji.length} ramalan memuat angka itu di dalam rentang 95%-nya.</p>
                  </>
                ) : <p className="mt-2 text-sm leading-relaxed text-redup">Rentang ini terlalu pendek untuk menyembunyikan sebagian tahun. Pilih rentang yang lebih panjang untuk melihat ujinya.</p>}
              </div>
            </div>
            <div className="max-w-none pt-6">
              <h3 className="font-bold">Pemeriksaan asumsi</h3>
              <ul className="mt-3 grid gap-x-12 gap-y-5 md:grid-cols-2">
                {asumsi(m, patah ? patahTerbaik(m.titik) : null).map((x) => (
                  <li key={x.nama} className="flex gap-3">
                    {x.lolos ? <Check size={20} className="mt-0.5 shrink-0 text-baik" aria-hidden /> : <TriangleAlert size={20} className="mt-0.5 shrink-0 text-[#96610a]" aria-hidden />}
                    <span><strong className="block">{x.nama}<span className="sr-only">{x.lolos ? ': terpenuhi' : ': perlu perhatian'}</span></strong><span className="text-sm leading-relaxed text-redup">{x.isi}</span></span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-redup">Dengan {m.titik.length} titik, uji-uji ini hanya bisa menangkap penyimpangan yang besar.</p>
            </div>
          </Tanya>
          <Tanya judul="Apa keterbatasannya?"><ul className="list-disc space-y-2.5 pl-5 marker:text-redup">{keterbatasan(m, target, terakhir).map((t) => <li key={t}>{t}</li>)}</ul></Tanya>
          <Tanya judul="Mengapa PDRB riil, bukan jumlah penduduk?">
            <p>Jumlah penduduk terlihat cocok untuk diramal, tetapi dasar perhitungannya berganti setelah Sensus Penduduk 2020. Angka sebelum dan sesudahnya tidak bisa disambung, dan sebagian besar berupa proyeksi, bukan hasil pencacahan tiap tahun. Regresi atas angka itu hanya akan meniru rumus proyeksinya.</p>
            <p>PDRB riil dihitung BPS setiap tahun sejak {pertama} dengan tahun dasar yang sama, jadi angkanya bisa dibandingkan dari awal sampai akhir.</p>
          </Tanya>
          <DataDipakai g={g} m={m} batas={batas} deret={deret} />
        </div>
      </div>
    </>
  );
}

function Kpi({ nama, nilai, ket }: { nama: string; nilai: string; ket: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-3.5">
      <dt className="text-sm font-semibold text-langit">{nama}</dt>
      <dd className="text-xl font-extrabold tabular-nums">{nilai}</dd>
      <dd className="col-span-2 mt-0.5 text-[13px] leading-snug text-langit-100">{ket}</dd>
    </div>
  );
}

function Tanya({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-4 border-t border-garis py-10 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <h2 className="text-xl leading-snug font-extrabold tracking-tight">{judul}</h2>
      <div className="min-w-0 space-y-4 text-[1.0625rem] leading-relaxed [&>p]:max-w-[68ch] [&>ul]:max-w-[68ch]">{children}</div>
    </section>
  );
}

function DataBaru({ tw }: { tw: UjiTriwulan }) {
  const rentang = tw.n === 1 ? `Triwulan ${tw.sampai}` : `Triwulan I–${tw.sampai}`;
  const posisi = { dalam: `masih di dalam rentang 95% tetapi ${tw.laju > tw.lajuModel ? 'lebih tinggi' : 'lebih rendah'} dari prediksi tengah model`, atas: 'di atas rentang 95% model', bawah: 'di bawah rentang 95% model' }[tw.posisi];
  return (
    <section id="data-baru" className="grid gap-x-12 gap-y-4 py-10 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <h2 className="text-xl leading-snug font-extrabold tracking-tight">Diuji dengan data {tw.tahun} yang sudah terbit</h2>
      <div className="min-w-0 text-[1.0625rem] leading-relaxed">
        <dl className="flex flex-wrap gap-x-14 gap-y-5">
          <div><dt className="text-sm font-semibold text-redup">{rentang} {tw.tahun} menurut BPS</dt><dd className="mt-1 text-3xl font-extrabold tracking-tight">{tw.laju >= 0 ? '+' : '−'}{pct(Math.abs(tw.laju))}</dd></div>
          <div><dt className="text-sm font-semibold text-redup">Setahun {tw.tahun} menurut model</dt><dd className="mt-1 text-3xl font-extrabold tracking-tight">{tw.lajuModel >= 0 ? '+' : '−'}{pct(Math.abs(tw.lajuModel))}</dd></div>
        </dl>
        <p className="mt-4 max-w-[68ch]">Model tidak pernah melihat angka triwulanan ini. Jika laju itu bertahan sampai akhir tahun, PDRB riil {tw.tahun} sekitar {rp(tw.perkiraan)}, {posisi}. Pertumbuhan dihitung terhadap triwulan yang sama tahun sebelumnya.</p>
      </div>
    </section>
  );
}

function TabelKoefisien({ m }: { m: Model }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel koefisien">
      <table className="w-full min-w-[42rem] text-[15px]" id="koefisien">
        <thead><tr className="border-b border-garis text-left text-sm text-redup">{['Koefisien', 'Nilai', 'Rentang 95%', 'Nilai p', 'Artinya'].map((x) => <th key={x} className="py-2 pr-5 font-semibold">{x}</th>)}</tr></thead>
        <tbody>{koefisien(m).map((k) => (
          <tr key={k.lambang} className="border-b border-garis align-top [&>td]:py-3 [&>td]:pr-5">
            <td className="font-bold whitespace-nowrap">{k.lambang}</td><td className="font-bold whitespace-nowrap tabular-nums">{k.nilai}</td><td className="whitespace-nowrap text-redup tabular-nums">{k.selang}</td><td className="whitespace-nowrap text-redup tabular-nums">{k.p}</td><td className="min-w-64">{k.arti}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function DataDipakai({ g, m, batas, deret }: { g: Gudang; m: Model; batas: number; deret: Observasi[] }) {
  const awal = deret[0]!.y;
  const terakhir = deret.at(-1)!.y;
  const baris = Array.from({ length: batas - awal + 1 }, (_, k) => {
    const y = awal + k;
    const o = deret.find((x) => x.y === y);
    const lalu = deret.find((x) => x.y === y - 1);
    const dalam = y >= m.awal && y <= m.akhir;
    const p = y > m.akhir ? m.prediksi(y) : null;
    const est = p ? p.nilai : dalam ? m.taksir(y) : null;
    return { y, o, p, est, tumbuh: o && lalu ? (o.v / lalu.v - 1) * 100 : null, beda: o && est !== null ? (est / (o.v / 1000) - 1) * 100 : null, status: !o ? 'Prediksi model' : y === terakhir ? 'Angka BPS, sangat sementara' : y === terakhir - 1 ? 'Angka BPS, sementara' : 'Angka BPS', peran: p ? 'Tidak dipakai' : dalam ? 'Dipakai model' : 'Tidak dipakai' };
  });
  const triwulan = g.semuaRinci('pdrb_adhk_triwulan', ['triwulan']);
  const sumber = [...new Map([...deret, ...triwulan].map((o) => [o.s, g.sumber(o)])).values()];
  const unduh = () => {
    const kolom = ['Tahun', 'Jenis angka', 'PDRB riil menurut BPS (triliun rupiah, harga 2010)', 'Estimasi atau prediksi model (triliun rupiah)', 'Batas bawah 95%', 'Batas atas 95%', 'Selisih model terhadap BPS (%)', 'Peran dalam analisis', 'Sumber', 'Tautan sumber'];
    const isi = baris.map((b) => {
      const s = b.o && g.sumber(b.o);
      return [b.y, b.status, b.o ? b.o.v / 1000 : '', b.est ?? '', b.p?.bawah ?? '', b.p?.atas ?? '', b.beda ?? '', b.peran, s ? `${s.penerbit}: ${s.judul}` : `Regresi Depok Analytics Lab atas data BPS ${m.awal}–${m.akhir}, bukan angka resmi BPS`, s?.url ?? ''].map(sel).join(',');
    });
    simpanCsv([kolom.map(sel).join(','), ...isi].join('\r\n'), `analytics-lab_${m.awal}-${m.akhir}`);
  };
  const minus = (v: number, d = 2) => `${v < 0 ? '−' : '+'}${pct(Math.abs(v), d)}`;
  return (
    <section className="border-t border-garis py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl font-extrabold tracking-tight">Data dan sumber</h2>
        <button onClick={unduh} className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"><Download size={16} aria-hidden /> Unduh CSV</button>
      </div>
      <div className="mt-5 max-h-[34rem] overflow-auto" tabIndex={0} role="region" aria-label="Tabel data analisis">
        <table className="w-full min-w-[46rem] text-sm tabular-nums" id="data-analisis">
          <thead><tr className="text-right text-redup [&>th]:sticky [&>th]:top-0 [&>th]:border-b [&>th]:border-garis [&>th]:bg-white [&>th]:py-2.5 [&>th]:pr-5 [&>th]:font-semibold"><th className="text-left">Tahun</th><th>Angka BPS (Rp triliun)</th><th>Tumbuh dari tahun lalu</th><th>Model (Rp triliun)</th><th>Selisih model</th><th className="text-left">Keterangan</th></tr></thead>
          <tbody>{baris.map((b) => (
            <tr key={b.y} className={`border-b border-garis text-right [&>td]:py-2 [&>td]:pr-5 ${b.o ? '' : 'bg-[#fdf6e6]'}`}>
              <td className="pl-1 text-left font-bold">{b.y}</td><td className="font-bold">{b.o ? angka(b.o.v / 1000, 2) : '–'}</td><td>{b.tumbuh === null ? '–' : minus(b.tumbuh)}</td><td>{b.est === null ? '–' : angka(b.est, 2)}</td><td>{b.beda === null ? '–' : minus(b.beda)}</td>
              <td className="text-left text-redup">{b.status}{b.o && b.peran === 'Tidak dipakai' ? ', tidak dipakai model' : ''}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="mt-6 grid gap-x-12 gap-y-4 text-sm leading-relaxed text-redup lg:grid-cols-2">
        <div>
          <h3 className="font-bold text-tinta">Sumber angka</h3>
          <ul className="mt-1.5 space-y-1.5">{sumber.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer" className="font-semibold text-biru-tua underline decoration-garis underline-offset-2 hover:decoration-biru">{s.judul}</a>, {s.penerbit}{s.diperbarui && `, diperbarui BPS ${tanggal(s.diperbarui.replace(' ', 'T') + '+07:00')}`}</li>)}</ul>
        </div>
        <div>
          <h3 className="font-bold text-tinta">Cara menghitung</h3>
          <p className="mt-1.5">Diambil lewat API BPS pada {tanggal(g.terakhirDiperbarui())}. Semua hasil dihitung ulang di browser Anda dengan metode kuadrat terkecil setiap kali pilihan diubah. Rentang prediksi memakai sebaran t. Perhitungannya telah dicocokkan dengan pustaka statistik statsmodels dan SciPy.</p>
        </div>
      </div>
    </section>
  );
}
