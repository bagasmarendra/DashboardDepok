import type { Dataset } from '../types/data.ts';

const KUNCI = 'ddc:dataset';
const MASA_CACHE_MS = 10 * 60 * 1000;
let janji: Promise<Dataset> | undefined;

function sahih(d: unknown): d is Dataset {
  const x = d as Dataset | null;
  return x?.versi === 1 && Array.isArray(x.indikator) && Array.isArray(x.observasi) && !!x.sumber;
}

function dariSesi(): Dataset | undefined {
  try {
    const { waktu, data } = JSON.parse(sessionStorage.getItem(KUNCI) ?? 'null') ?? {};
    return Date.now() - waktu < MASA_CACHE_MS && sahih(data) ? data : undefined;
  } catch {
    return undefined;
  }
}

async function unduh(): Promise<Dataset> {
  const res = await fetch('data/dataset.json', { cache: 'no-cache', signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Berkas data tidak dapat dibuka (HTTP ${res.status}).`);
  const data: unknown = await res.json();
  if (!sahih(data)) throw new Error('Isi berkas data tidak sesuai format.');
  try {
    sessionStorage.setItem(KUNCI, JSON.stringify({ waktu: Date.now(), data }));
  } catch {
    // Penyimpanan penuh atau diblokir: cukup memakai cache memori.
  }
  return data;
}

/** Muat dataset satu kali per sesi (cache memori + sessionStorage). `paksa` melewati cache. */
export function muatDataset(paksa = false): Promise<Dataset> {
  if (paksa || !janji) {
    const tersimpan = paksa ? undefined : dariSesi();
    janji = tersimpan ? Promise.resolve(tersimpan) : unduh();
    janji.catch(() => (janji = undefined));
  }
  return janji;
}
