import { KECAMATAN, KODE_DEPOK } from '../src/lib/kecamatan.ts';
import type { DatasetKecamatan, IndikatorKecamatan, PetaBatas } from '../src/types/spasial.ts';
import type { CacheApi, Dataset, Dimensi, Indikator, Observasi, StatusApi, Sumber } from '../src/types/data.ts';

/** Format ringkas data/kutipan-bps.json. */
export interface BerkasKutipan {
  diakses: string;
  sumber: Record<string, Omit<Sumber, 'id' | 'jenis' | 'diakses'>>;
  data: { i: string; s: string; y: number; p?: string; n?: string; putus?: boolean; dim?: string; v: Record<string, number> }[];
}

export const WILAYAH: Record<string, string> = {
  '3276': 'Kota Depok',
  '3275': 'Kota Bekasi',
  '3271': 'Kota Bogor',
  '3273': 'Kota Bandung',
  '3674': 'Kota Tangerang Selatan',
  '3200': 'Jawa Barat',
};

export function bukaKutipan(b: BerkasKutipan): { sumber: Record<string, Sumber>; observasi: Observasi[] } {
  const sumber: Record<string, Sumber> = {};
  for (const [id, s] of Object.entries(b.sumber)) sumber[id] = { id, jenis: 'kutipan', diakses: b.diakses, ...s };
  const observasi = b.data.flatMap((blok) =>
    Object.entries(blok.v).map(([kunci, v]): Observasi => {
      const o: Observasi = { i: blok.i, r: blok.dim ? '3276' : kunci, y: blok.y, v, s: blok.s };
      if (blok.dim) {
        const bagian = kunci.split('|');
        o.d = Object.fromEntries(blok.dim.split('|').map((d, k) => [d as Dimensi, bagian[k]!]));
      }
      if (blok.p) o.p = blok.p;
      if (blok.n) o.n = blok.n;
      if (blok.putus) o.putus = true;
      return o;
    }),
  );
  return { sumber, observasi };
}

export const kunciObs = (o: Observasi) =>
  [o.i, o.r, o.y, ...Object.entries(o.d ?? {}).sort(([a], [b]) => a.localeCompare(b)).flat()].join('|');

/** Untuk indikator berdimensi, satu tahun data tidak boleh bercampur sumber (total bisa tidak konsisten). */
const kunciGrup = (o: Observasi) => `${o.i}|${o.r}|${o.y}|${Object.keys(o.d ?? {}).sort().join(',')}|${o.d?.jenjang ?? ''}`;

/** Putuskan deret pada data pertama setelah dasar perhitungannya berubah. Masukan sudah urut tahun. */
export function tandaiPutus(urut: Observasi[], indikator: Pick<Indikator, 'id' | 'putus'>[]): Observasi[] {
  const ind = new Map(indikator.map((i) => [i.id, i]));
  const sebelum = new Map<string, number>();
  return urut.map((o) => {
    const deret = kunciObs({ ...o, y: 0 });
    const lalu = sebelum.get(deret);
    sebelum.set(deret, o.y);
    const alasan = Object.entries(ind.get(o.i)?.putus ?? {}).findLast(([t]) => lalu !== undefined && lalu < Number(t) && o.y >= Number(t))?.[1];
    return alasan ? { ...o, putus: true, n: o.n ?? alasan } : o;
  });
}

/** Nilai API selalu menang atas kutipan; perbedaannya dicatat untuk audit. */
export function gabung(
  indikator: Indikator[],
  kutipan: { sumber: Record<string, Sumber>; observasi: Observasi[] },
  api: CacheApi,
  sekarang: string,
): Dataset {
  const grupApi = new Set(api.observasi.map(kunciGrup));
  const petaApi = new Map(api.observasi.map((o) => [kunciObs(o), o]));
  const selisih: StatusApi['selisih'] = [];
  for (const k of kutipan.observasi) {
    const a = petaApi.get(kunciObs(k));
    if (a && Math.abs(a.v - k.v) > Math.max(0.011, Math.abs(k.v) * 0.0005))
      selisih.push({ indikator: k.i, wilayah: k.r, tahun: k.y, api: a.v, kutipan: k.v });
  }
  const gabungan = [...api.observasi, ...kutipan.observasi.filter((k) => !grupApi.has(kunciGrup(k)))].sort(
    (a, b) => a.i.localeCompare(b.i) || a.r.localeCompare(b.r) || a.y - b.y,
  );
  const observasi = tandaiPutus(gabungan, indikator);
  const semua = { ...kutipan.sumber, ...api.sumber };
  const terpakai = new Set(observasi.map((o) => o.s));
  return {
    versi: 1,
    dibuat: sekarang,
    api: { ...api.status, selisih },
    wilayah: WILAYAH,
    indikator,
    sumber: Object.fromEntries(Object.entries(semua).filter(([id]) => terpakai.has(id))),
    observasi,
  };
}

/** Pemeriksaan akhir. Mengembalikan daftar kesalahan; build digagalkan bila tidak kosong. */
export function periksa(d: Omit<Dataset, 'indikator'> & { indikator: Pick<Indikator, 'id' | 'wajar'>[] }): string[] {
  const salah: string[] = [];
  const ind = new Map(d.indikator.map((i) => [i.id, i]));
  const terlihat = new Set<string>();
  for (const o of d.observasi) {
    const nama = kunciObs(o);
    const i = ind.get(o.i);
    if (!i) salah.push(`${nama}: indikator tidak dikenal`);
    else if (!Number.isFinite(o.v) || o.v < i.wajar[0] || o.v > i.wajar[1]) {
      if (!(o.d && o.v === 0)) salah.push(`${nama}: nilai ${o.v} di luar rentang wajar`);
    }
    if (!d.sumber[o.s]?.url.startsWith('https://')) salah.push(`${nama}: sumber tidak valid`);
    if (!d.wilayah[o.r]) salah.push(`${nama}: wilayah tidak dikenal`);
    if (o.y < 1990 || o.y > new Date(d.dibuat).getUTCFullYear() + 1) salah.push(`${nama}: tahun tidak masuk akal`);
    if (terlihat.has(nama)) salah.push(`${nama}: data ganda`);
    terlihat.add(nama);
  }
  return salah;
}

/** Statistik per kecamatan. Hanya dari API BPS, tanpa kutipan, tanpa geometri. */
export function gabungKecamatan(indikator: IndikatorKecamatan[], api: CacheApi, sekarang: string): DatasetKecamatan {
  const urut = api.observasi.toSorted((a, b) => a.i.localeCompare(b.i) || a.r.localeCompare(b.r) || a.y - b.y);
  return {
    versi: 1,
    dibuat: sekarang,
    api: { ...api.status, selisih: [] },
    wilayah: { [KODE_DEPOK]: 'Kota Depok', ...Object.fromEntries(KECAMATAN.map((k) => [k.kode, k.nama])) },
    indikator,
    sumber: api.sumber,
    observasi: tandaiPutus(urut, indikator),
  };
}

/**
 * Bahan Depok Analytics Lab. PDRB riil yang sudah ada di dashboard dipakai apa adanya, jadi kedua halaman
 * tidak pernah menampilkan angka berbeda; tabel lab hanya melengkapi tahun yang belum ada dan triwulanan.
 */
export function gabungLab(dataset: Dataset, indikatorLab: Indikator[], api: CacheApi): Dataset {
  const utama = dataset.observasi.filter((o) => o.i === 'pdrb_adhk' && o.r === KODE_DEPOK);
  const ada = new Set(utama.map(kunciObs));
  const observasi = [...utama, ...api.observasi.filter((o) => !ada.has(kunciObs(o)))].sort((a, b) => a.i.localeCompare(b.i) || a.y - b.y || (a.d?.triwulan ?? '').localeCompare(b.d?.triwulan ?? ''));
  const terpakai = new Set(observasi.map((o) => o.s));
  return {
    versi: 1,
    dibuat: dataset.dibuat,
    api: { ...api.status, selisih: [] },
    wilayah: { [KODE_DEPOK]: WILAYAH[KODE_DEPOK]! },
    indikator: [...dataset.indikator.filter((i) => i.id === 'pdrb_adhk'), ...indikatorLab],
    sumber: Object.fromEntries(Object.entries({ ...api.sumber, ...dataset.sumber }).filter(([id]) => terpakai.has(id))),
    observasi,
  };
}

/** Selain pemeriksaan umum: kode di peta dan di statistik harus sama persis, dan jumlah kecamatan cocok dengan total kota. */
export function periksaKecamatan(d: DatasetKecamatan, peta: PetaBatas): string[] {
  const salah = periksa(d);
  const kodePeta = peta.features.map((f) => f.properties.kode).sort().join();
  if (kodePeta !== KECAMATAN.map((k) => k.kode).sort().join()) salah.push(`kode wilayah di peta tidak sama dengan daftar baku: ${kodePeta}`);
  const jumlah = new Set(d.indikator.filter((i) => i.sifat === 'jumlah').map((i) => i.id));
  const grup = new Map<string, { n: number; isi: number; kota?: number }>();
  for (const o of d.observasi) {
    if (!jumlah.has(o.i)) continue;
    const k = kunciObs({ ...o, r: '' });
    const g = grup.get(k) ?? { n: 0, isi: 0 };
    if (o.r === KODE_DEPOK) g.kota = o.v;
    else (g.n++, (g.isi += o.v));
    grup.set(k, g);
  }
  // Luas dan kepadatan boleh berbeda sedikit karena pembulatan.
  for (const [k, g] of grup) if (g.kota !== undefined && g.n === KECAMATAN.length && Math.abs(g.isi - g.kota) > Math.max(0.05, g.kota * 0.005)) salah.push(`${k}: jumlah kecamatan ${g.isi} tidak sama dengan total kota ${g.kota}`);
  return salah;
}
