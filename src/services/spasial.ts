import { DataSpasial } from '../lib/spasial.ts';
import type { DatasetKecamatan, PetaBatas } from '../types/spasial.ts';

/** Geografi dan statistik adalah dua berkas terpisah; keduanya baru diunduh saat halaman peta dibuka. */
const BERKAS = { statistik: 'data/kecamatan.json', batas: 'geo/kecamatan-depok.geojson' };
let janji: Promise<DataSpasial> | undefined;

async function unduh<T>(url: string, nama: string, sahih: (x: T) => boolean, cache: RequestCache): Promise<T> {
  const res = await fetch(url, { cache, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${nama} tidak dapat dibuka (HTTP ${res.status}).`);
  const isi = (await res.json()) as T;
  if (!sahih(isi)) throw new Error(`Isi ${nama.toLowerCase()} tidak sesuai format.`);
  return isi;
}

/** Cache memori selama halaman terbuka; browser menyimpan batas wilayah karena jarang berubah. */
export function muatSpasial(): Promise<DataSpasial> {
  janji ??= Promise.all([
    unduh<DatasetKecamatan>(BERKAS.statistik, 'Data kecamatan', (d) => d?.versi === 1 && Array.isArray(d.observasi) && Array.isArray(d.indikator), 'no-cache'),
    unduh<PetaBatas>(BERKAS.batas, 'Batas wilayah', (p) => p?.features?.length === 11, 'default'),
  ]).then(([d, p]) => new DataSpasial(d, p));
  janji.catch(() => (janji = undefined));
  return janji;
}
