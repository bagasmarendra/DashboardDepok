import { Gudang } from '../lib/gudang.ts';
import type { Dataset } from '../types/data.ts';

let janji: Promise<Gudang> | undefined;

/** Bahan analisis baru diunduh saat halaman lab dibuka; disimpan selama halaman terbuka. */
export function muatLab(): Promise<Gudang> {
  janji ??= (async () => {
    const res = await fetch('data/lab.json', { cache: 'no-cache', signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`Data analisis tidak dapat dibuka (HTTP ${res.status}).`);
    const d = (await res.json()) as Dataset;
    if (d?.versi !== 1 || !Array.isArray(d.observasi) || !Array.isArray(d.indikator)) throw new Error('Isi data analisis tidak sesuai format.');
    return new Gudang(d);
  })();
  janji.catch(() => (janji = undefined));
  return janji;
}
