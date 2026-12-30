import type { Indikator, Observasi } from '../types/data.ts';

const nf = (min: number, maks: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: min, maximumFractionDigits: maks });

export const angka = (v: number, desimal = 0) => nf(desimal, desimal).format(v);

export interface NilaiTampil {
  angka: string;
  satuan: string;
}

/** Bentuk mudah dibaca: "Rp101,2 triliun", "2,31%", "2.167.961 jiwa". */
export function tampil(i: Indikator, v: number): NilaiTampil {
  switch (i.satuan) {
    case '%':
      return { angka: `${angka(v, i.desimal)}%`, satuan: '' };
    case 'miliar rupiah':
      return v >= 1000 ? { angka: `Rp${nf(1, 1).format(v / 1000)}`, satuan: 'triliun' } : { angka: `Rp${nf(0, 1).format(v)}`, satuan: 'miliar' };
    case 'ribu rupiah':
      return { angka: `Rp${nf(1, 1).format(v / 1000)}`, satuan: 'juta per orang per tahun' };
    case 'ribu rupiah/orang/tahun':
      return { angka: `Rp${nf(1, 1).format(v / 1000)}`, satuan: 'juta per orang per tahun' };
    case 'rupiah/orang/bulan':
      return { angka: `Rp${angka(v)}`, satuan: 'per orang per bulan' };
    case 'ribu jiwa':
      return { angka: angka(v * 1000), satuan: 'jiwa' };
    case 'indeks':
      return { angka: angka(v, i.desimal), satuan: '' };
    default:
      return { angka: angka(v, i.desimal), satuan: i.satuan };
  }
}

export const teksNilai = (i: Indikator, v: number) => {
  const t = tampil(i, v);
  return t.satuan ? `${t.angka} ${t.satuan}` : t.angka;
};

/** Satuan ringkas untuk grafik. `kali` mengubah nilai asli ke satuan ringkas itu. */
function ringkas(i: Indikator, acuan: number): { kali: number; desimal: number; awal: string; akhir: string } {
  // Spasi tak-terputus menjaga angka dan satuannya tetap sebaris.
  if (i.satuan === '%') return { kali: 1, desimal: i.desimal, awal: '', akhir: '%' };
  if (i.satuan === 'miliar rupiah') return { kali: 1e-3, desimal: Math.abs(acuan) < 100 ? 2 : 1, awal: 'Rp', akhir: '\u00a0T' };
  if (i.satuan.startsWith('ribu rupiah')) return { kali: 1e-3, desimal: 1, awal: 'Rp', akhir: '\u00a0jt' };
  if (i.satuan.startsWith('rupiah')) return { kali: 1e-3, desimal: 0, awal: 'Rp', akhir: '\u00a0rb' };
  const k = i.satuan === 'ribu jiwa' ? 1000 : 1;
  if (Math.abs(acuan * k) >= 1e6) return { kali: k / 1e6, desimal: 2, awal: '', akhir: '\u00a0jt' };
  if (Math.abs(acuan * k) >= 1e4) return { kali: k / 1e3, desimal: 1, awal: '', akhir: '\u00a0rb' };
  return { kali: k, desimal: i.desimal, awal: '', akhir: '' };
}

/** Versi pendek untuk label grafik. */
export function pendek(i: Indikator, v: number): string {
  const r = ringkas(i, v);
  return `${r.awal}${angka(v * r.kali, r.desimal)}${r.akhir}`;
}

export interface Skala {
  domain: [number, number];
  garis: number[];
  teks: (v: number) => string;
}

/** Sumbu dengan langkah bulat (1, 2, atau 5 kali pangkat sepuluh) dan jumlah desimal seragam. */
export function skala(i: Indikator, nilai: number[]): Skala {
  const min = Math.min(...nilai);
  const maks = Math.max(...nilai);
  const jarak = (maks - min) * 0.22 || Math.abs(maks) * 0.05 || 1;
  const bawah = min >= 0 ? Math.max(0, min - jarak) : min - jarak;
  const kasar = (maks + jarak - bawah) / 4;
  const pangkat = 10 ** Math.floor(Math.log10(kasar));
  const langkah = pangkat * ([1, 2, 5].find((x) => x * pangkat >= kasar * 0.8) ?? 10);
  const a = Math.floor(bawah / langkah);
  const z = Math.ceil((maks + jarak * 0.6) / langkah);
  const garis = Array.from({ length: z - a + 1 }, (_, k) => Number(((a + k) * langkah).toPrecision(12)));
  const r = ringkas(i, maks);
  const desimal = Math.max(0, -Math.floor(Math.log10(langkah * r.kali) + 1e-9));
  return { domain: [garis[0]!, garis.at(-1)!], garis, teks: (v) => `${r.awal}${angka(v * r.kali, desimal)}${r.akhir}` };
}

export const periode = (o: Observasi) => o.p ?? String(o.y);

export const rentang = (daftar: Observasi[]): string => {
  const y = [...new Set(daftar.map((o) => o.y))].sort((a, b) => a - b);
  if (!y.length) return '–';
  if (y.length === 1) return daftar.every((o) => periode(o) === periode(daftar[0]!)) ? periode(daftar[0]!) : String(y[0]);
  return `${y[0]}–${y.at(-1)}`;
};

export const tanggal = (iso?: string) =>
  iso ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(iso)) : '–';
