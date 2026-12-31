import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, CircleAlert, Layers, RefreshCw, RotateCcw } from 'lucide-react';
import { PetaDepok, type IsiWilayah } from '../charts/PetaDepok.tsx';
import { BilahWaktu } from '../components/spasial/BilahWaktu.tsx';
import { PanelWilayah } from '../components/spasial/PanelWilayah.tsx';
import { HANYA_KOTA, PemilihLapisan } from '../components/spasial/PemilihLapisan.tsx';
import { useGudang } from '../context/DataContext.tsx';
import { angka, periode, teksNilai } from '../lib/format.ts';
import { KECAMATAN, namaKecamatan } from '../lib/kecamatan.ts';
import { BIRU_KELAS, hitungKelas, nomorKelas, WARNA_KOSONG, type DataSpasial, type Kelas, type Lapisan } from '../lib/spasial.ts';
import { muatSpasial } from '../services/spasial.ts';

const AWAL = 'kec_penduduk';
const sahKode = (x: string | null) => (KECAMATAN.some((k) => k.kode === x) ? x : null);

/** Nilai media query yang ikut berubah saat ukuran layar berubah. */
function useMedia(q: string) {
  const [cocok, setCocok] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const ubah = () => setCocok(m.matches);
    m.addEventListener('change', ubah);
    return () => m.removeEventListener('change', ubah);
  }, [q]);
  return cocok;
}

/**
 * Pilihan pengguna, disimpan di komponen lalu disalin ke alamat halaman. Router memperbarui alamat sedikit
 * terlambat, jadi alamat tidak dipakai langsung sebagai sumber: tekan tombol cepat-cepat akan ada yang hilang.
 */
function usePilihan() {
  const [alamat, setAlamat] = useSearchParams();
  const [p, setP] = useState(alamat);
  useEffect(() => {
    if (p.toString() !== alamat.toString()) setAlamat(p, { replace: true });
    // Hanya bereaksi pada pilihan baru; alamat yang datang belakangan tidak boleh menimpanya.
  }, [p]);
  useEffect(() => {
    // Terpicu hanya bila pengguna sendiri mengubah alamat, bukan saat halaman ini menulisnya.
    const baca = () => {
      const [jalur, isi = ''] = location.hash.slice(1).split('?');
      if (jalur === '/peta') setP(new URLSearchParams(isi));
    };
    addEventListener('hashchange', baca);
    return () => removeEventListener('hashchange', baca);
  }, []);
  const atur = useCallback((ubah: Record<string, string | null>) => setP((lama) => {
    const n = new URLSearchParams(lama);
    for (const [k, v] of Object.entries(ubah)) if (v === null) n.delete(k);
    else n.set(k, v);
    return n;
  }), []);
  return [p, atur] as const;
}

export default function Peta() {
  const [d, setD] = useState<DataSpasial | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const muat = useCallback(() => {
    setGalat(null);
    muatSpasial().then(setD, (e: Error) => setGalat(e.message));
  }, []);
  useEffect(muat, [muat]);

  if (galat)
    return (
      <div role="alert" className="mx-auto max-w-lg px-6 py-24 text-center">
        <CircleAlert className="mx-auto text-buruk" size={36} aria-hidden />
        <h1 className="mt-4 text-xl font-bold">Peta gagal dimuat</h1>
        <p className="mt-2 text-redup">{galat} Halaman lain tetap bisa dibuka.</p>
        <button onClick={muat} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-biru px-4 py-2.5 font-semibold text-white hover:bg-biru-tua"><RefreshCw size={16} aria-hidden /> Coba lagi</button>
      </div>
    );
  if (!d)
    return (
      <div role="status" className="grid h-[calc(100dvh-4rem)] animate-pulse place-items-center bg-langit-100 lg:h-dvh"><p className="font-semibold text-redup">Memuat batas kecamatan dan data…</p></div>
    );
  if (!d.data.observasi.length)
    return <p className="px-6 py-24 text-center text-redup">Data kecamatan belum diambil dari API BPS, jadi peta belum bisa ditampilkan.</p>;
  return <Isi d={d} />;
}

function Legenda({ nama, satuan, kelas, adaKosong }: { nama: string; satuan: string; kelas: Kelas; adaKosong: boolean }) {
  return (
    <div className="flex flex-col gap-x-6 gap-y-2 border-t border-garis bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:px-6" role="group" aria-label="Legenda">
      <p className="text-[13px] leading-tight sm:w-36 sm:shrink-0"><span className="font-bold">{nama}</span> <span className="text-xs text-redup sm:block">{satuan === '%' ? 'persen' : satuan}</span></p>
      <ul className="flex min-w-0 flex-1 gap-0.5 text-[11px] leading-tight tabular-nums sm:text-xs" title="Skala warna sama untuk semua tahun">
        {kelas.label.map((x, k) => <li key={x} className="min-w-0 flex-1"><span className="mb-1 block h-3" style={{ background: kelas.warna[k] }} aria-hidden />{x}</li>)}
        {adaKosong && <li className="ml-2 min-w-0 flex-1"><span className="mb-1 block h-3 border border-[#b4c0cc]" style={{ background: WARNA_KOSONG }} aria-hidden />Tidak ada isian</li>}
      </ul>
    </div>
  );
}

function BelumPerKecamatan({ id }: { id: string }) {
  const g = useGudang();
  const i = g.indikator(id);
  const o = g.pada(id, null);
  const rinci = o ? [] : g.rinci(id, ['umur'], null);
  return (
    <div role="status" className="absolute inset-x-4 bottom-8 z-10 mx-auto max-w-md sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 rounded-2xl border border-garis bg-white p-5 shadow-lg sm:p-6">
      <p className="text-lg leading-snug font-bold">{i.nama} belum tersedia pada tingkat kecamatan</p>
      <p className="mt-2 text-sm leading-relaxed text-redup">BPS menerbitkannya untuk Kota Depok secara keseluruhan. Angka kota tidak dibagi ke kecamatan karena hasilnya hanya tebakan.</p>
      {(o || rinci.length > 0) && (
        <dl className="mt-4 border-t border-garis pt-3 text-sm">
          <dt className="text-redup">Kota Depok, {periode(o ?? rinci[0]!)}</dt>
          {o ? <dd className="text-2xl font-extrabold">{teksNilai(i, o.v)}</dd> : rinci.map((x) => <dd key={x.d!.umur} className="mt-1 flex justify-between"><span>{x.d!.umur}</span><span className="font-bold">{teksNilai(i, x.v)}</span></dd>)}
        </dl>
      )}
      <Link to={HANYA_KOTA[id]!.halaman} className="mt-4 inline-block text-sm font-semibold text-biru-tua underline underline-offset-2">Lihat perkembangannya di dashboard</Link>
    </div>
  );
}

function Isi({ d }: { d: DataSpasial }) {
  const g = useGudang();
  const [p, atur] = usePilihan();
  const [memilihB, setMemilihB] = useState(false);
  const [petaDasar, setPetaDasar] = useState(true);
  const [dasarGagal, setDasarGagal] = useState(false);
  const [ulang, setUlang] = useState(0);
  const refPanel = useRef<HTMLElement>(null);
  const lebar = useMedia('(min-width: 80rem)');

  // Semua pilihan ada di alamat halaman, sehingga tampilan bisa dibagikan.
  const minta = p.get('i') ?? AWAL;
  const id = HANYA_KOTA[minta] || d.pilihan().some((x) => x.id === minta) ? minta : AWAL;
  const [rinci, per] = [p.get('rinci') ?? undefined, p.get('per') === '1'];
  const lapisan = useMemo(() => (HANYA_KOTA[id] ? null : d.rapikan({ id, rinci, per })), [d, id, rinci, per]);
  const tersedia = useMemo(() => (lapisan ? d.tahun(lapisan) : []), [d, lapisan]);
  const mintaTahun = Number(p.get('th')) || Infinity;
  const tahun = tersedia.toReversed().reduce((m, t) => (Math.abs(t - mintaTahun) < Math.abs(m - mintaTahun) ? t : m), tersedia.at(-1) ?? d.rentang()[1]);
  const a = sahKode(p.get('kec'));
  const b = a && p.get('dgn') !== a ? sahKode(p.get('dgn')) : null;

  const i = lapisan && d.tampil(lapisan);
  const kelas = useMemo<Kelas>(() => (lapisan ? hitungKelas(d.tampil(lapisan), d.semua(lapisan).map((o) => o.v)) : { batas: [], warna: [], label: [] }), [d, lapisan]);
  const isi = useMemo(() => {
    const hasil: Record<string, IsiWilayah> = {};
    const nilai = lapisan ? d.pada(lapisan, tahun) : [];
    for (const { kode } of KECAMATAN) {
      const o = nilai.find((x) => x.r === kode);
      if (!lapisan || !o) {
        hasil[kode] = { teks: lapisan ? 'Tidak ada isian' : 'Belum tersedia per kecamatan' };
        continue;
      }
      const t = d.tampil(lapisan);
      const warna = kelas.warna[nomorKelas(kelas, o.v)]!;
      hasil[kode] = { teks: teksNilai(t, o.v), label: angka(o.v, t.desimal) + (t.satuan === '%' ? '%' : ''), warna, gelap: BIRU_KELAS.indexOf(warna) >= 2 };
    }
    return hasil;
  }, [d, lapisan, tahun, kelas]);
  const putus = useMemo(() => {
    const m: Record<number, string> = {};
    if (lapisan) for (const o of d.semua(lapisan)) if (o.putus) m[o.y] = lapisan.per ? 'Jumlah penduduk pembaginya memakai dasar yang berbeda, jadi angka sebelum dan sesudahnya tidak bisa dibandingkan langsung.' : (o.n ?? 'Angka sebelum dan sesudahnya tidak bisa dibandingkan langsung.');
    return m;
  }, [d, lapisan]);
  const adaKosong = !!lapisan && Object.values(isi).some((x) => !x.warna);

  const pilihWilayah = useCallback((x: string | null, y: string | null = null) => {
    atur({ kec: x, dgn: y });
    if (!x || y) setMemilihB(false);
  }, [atur]);
  const klikPeta = (kode: string) => {
    if (a && (memilihB || b)) return kode === a ? undefined : pilihWilayah(a, kode === b ? null : kode);
    pilihWilayah(kode === a ? null : kode);
  };
  const pilihLapisan = (l: Lapisan) => atur({ i: l.id === AWAL ? null : l.id, rinci: l.rinci ?? null, per: l.per ? '1' : null });
  const pilihTahun = useCallback((t: number) => atur({ th: String(t) }), [atur]);
  const reset = () => {
    atur({ th: null, kec: null, dgn: null });
    setMemilihB(false);
    setUlang((n) => n + 1);
  };
  const gagalDasar = useCallback(() => {
    setPetaDasar(false);
    setDasarGagal(true);
  }, []);

  // Panel selalu mulai dari atas ketika wilayah yang dilihat berganti.
  useEffect(() => {
    refPanel.current?.scrollTo(0, 0);
  }, [a, b]);

  const tombolPeta = 'flex h-9 items-center gap-1.5 rounded-lg border border-garis bg-white px-3 text-[13px] font-semibold text-tinta hover:border-biru';
  return (
    <div className="bg-white xl:grid xl:h-dvh xl:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="flex min-w-0 flex-col xl:h-dvh">
        <div className="border-b border-garis px-4 py-3 sm:px-6">
          <div className="mb-2.5 flex flex-wrap items-baseline gap-x-3">
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Depok Spatial Intelligence</h1>
            <p lang="en" className="text-sm text-redup">Explore Depok Through Data.</p>
          </div>
          <PemilihLapisan d={d} g={g} id={id} lapisan={lapisan} onPilih={pilihLapisan} />
        </div>
        <div className="relative xl:min-h-0 xl:flex-1">
          <div className="relative h-[62dvh] min-h-80 xl:absolute xl:inset-0 xl:h-auto xl:min-h-0">
            <PetaDepok
              peta={d.peta} isi={isi} judul={i?.nama ?? g.indikator(id).nama} keterangan={lapisan ? `${tahun}, BPS Kota Depok${i!.turunan || lapisan.per ? ' (dihitung dashboard)' : ''}` : ''}
              a={a} b={b} onPilih={klikPeta} petaDasar={petaDasar} onPetaDasarGagal={gagalDasar} ulang={ulang} roda={lebar}
            />
            <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col items-start gap-2 pr-14 *:pointer-events-auto">
              <button onClick={reset} className={tombolPeta}><RotateCcw size={15} aria-hidden /> Reset peta</button>
              <button onClick={() => { setDasarGagal(false); setPetaDasar(!petaDasar); }} aria-pressed={petaDasar} className={tombolPeta}><Layers size={15} aria-hidden /> {petaDasar ? 'Sembunyikan jalan' : 'Tampilkan jalan'}</button>
              {dasarGagal && <p role="status" className="w-full max-w-72 rounded-lg bg-white px-3 py-2 text-[13px] shadow-sm">Latar jalan dari OpenStreetMap tidak bisa dimuat. Peta kecamatan tetap berfungsi.</p>}
              {memilihB && a && !b && <p role="status" className="w-full max-w-72 rounded-lg bg-navy-900 px-3 py-2 text-[13px] font-semibold text-white">Klik kecamatan yang ingin dibandingkan dengan {namaKecamatan(a)}.</p>}
            </div>
            {!lapisan && <BelumPerKecamatan id={id} />}
            {a && !lebar && (
              <button onClick={() => refPanel.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} className="absolute right-3 bottom-8 z-10 flex items-center gap-2 rounded-lg bg-navy-900 px-3 py-2 text-sm font-semibold text-white">
                {b ? `${namaKecamatan(a)} dan ${namaKecamatan(b)}` : `Rincian ${namaKecamatan(a)}`} <ArrowDown size={15} aria-hidden />
              </button>
            )}
          </div>
        </div>
        {lapisan && <Legenda nama={i!.nama} satuan={i!.satuan} kelas={kelas} adaKosong={adaKosong} />}
        {lapisan && <BilahWaktu key={`${lapisan.id}${lapisan.rinci}${lapisan.per}`} tahun={tahun} tersedia={tersedia} rentang={d.rentang()} putus={putus} onPilih={pilihTahun} />}
      </div>
      <aside ref={refPanel} aria-label="Rincian wilayah" tabIndex={-1} className="scroll-mt-16 border-t border-garis outline-none xl:h-dvh xl:overflow-y-auto xl:border-t-0 xl:border-l">
        <PanelWilayah d={d} lapisan={lapisan} tahun={tahun} kelas={kelas} a={a} b={b} memilihB={memilihB} onPilih={pilihWilayah} onMemilihB={setMemilihB} onLapisan={pilihLapisan} onTahun={pilihTahun} />
      </aside>
    </div>
  );
}
