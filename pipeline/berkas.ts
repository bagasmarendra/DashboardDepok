import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { CacheApi, Indikator } from '../src/types/data.ts';

const jalur = (p: string) => new URL(`../${p}`, import.meta.url);

export const bacaJson = <T>(p: string): T => JSON.parse(readFileSync(jalur(p), 'utf8')) as T;
export const tulisJson = (p: string, isi: unknown, rapat = false) => writeFileSync(jalur(p), JSON.stringify(isi, null, rapat ? undefined : 1) + '\n');

export const bacaIndikator = () => bacaJson<Indikator[]>('data/indikator.json');

export const CACHE_KOSONG: CacheApi = { status: { status: 'belum-dikonfigurasi', masalah: [] }, sumber: {}, observasi: [] };
export const bacaCache = (): CacheApi => (existsSync(jalur('data/api-bps.json')) ? bacaJson<CacheApi>('data/api-bps.json') : CACHE_KOSONG);
export const bacaKatalog = (): Record<string, string[]> => (existsSync(jalur('data/katalog-variabel.json')) ? bacaJson('data/katalog-variabel.json') : {});
