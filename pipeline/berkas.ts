import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { CacheApi, Indikator } from '../src/types/data.ts';
import type { IndikatorKecamatan } from '../src/types/spasial.ts';

const jalur = (p: string) => new URL(`../${p}`, import.meta.url);

export const bacaJson = <T>(p: string): T => JSON.parse(readFileSync(jalur(p), 'utf8')) as T;
export const tulisJson = (p: string, isi: unknown, rapat = false) => writeFileSync(jalur(p), JSON.stringify(isi, null, rapat ? undefined : 1) + '\n');

export const bacaIndikator = () => bacaJson<Indikator[]>('data/indikator.json');

export const bacaIndikatorKecamatan = () => bacaJson<IndikatorKecamatan[]>('data/indikator-kecamatan.json');

/** Indikator tambahan yang hanya dipakai Depok Analytics Lab. */
export const bacaIndikatorLab = () => bacaJson<Indikator[]>('data/indikator-lab.json');

export const CACHE_KOSONG: CacheApi = { status: { status: 'belum-dikonfigurasi', masalah: [] }, sumber: {}, observasi: [] };
export const bacaCache = (p = 'data/api-bps.json'): CacheApi => (existsSync(jalur(p)) ? bacaJson<CacheApi>(p) : CACHE_KOSONG);
export const bacaKatalog = (): Record<string, string[]> => (existsSync(jalur('data/katalog-variabel.json')) ? bacaJson('data/katalog-variabel.json') : {});
