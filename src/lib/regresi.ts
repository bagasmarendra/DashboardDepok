/**
 * Satu-satunya analisis di Depok Analytics Lab: regresi log-linear PDRB riil terhadap tahun,
 * dengan patahan pada 2020 (garis boleh turun dan berganti kemiringan).
 *
 *   ln(PDRB) = a + b·t + c·D + d·D·(tahun − 2020),   t = tahun − tahun awal,  D = 1 mulai 2020
 */
import { durbinWatson, kuantilT, ols, pF, pKhi, pT, shapiroWilk, type HasilOls } from './statistik.ts';

/** Ditentukan dari peristiwanya (pandemi), bukan dicari dari data. */
export const TAHUN_PATAH = 2020;
/** Titik paling sedikit untuk satu analisis, dan di setiap sisi patahan. */
export const MIN_TITIK = 5;
const MIN_SISI = 3;
const YAKIN = 0.95;

/** v dalam triliun rupiah. */
export interface Titik { y: number; v: number }
export interface Selang { nilai: number; bawah: number; atas: number }
export interface Koefisien extends Selang { id: 'a' | 'b' | 'c' | 'd'; se: number; p: number }

export interface Model {
  awal: number;
  akhir: number;
  titik: Titik[];
  /** "dipakai" bila kedua sisi 2020 cukup titik; selain itu alasan mengapa garisnya tunggal. */
  patahan: 'dipakai' | 'semua-sebelum' | 'semua-sejak' | 'titik-kurang';
  koef: Koefisien[];
  r2: number;
  r2Adj: number;
  df: number;
  /** Laju pertumbuhan tren, persen per tahun. `sejak` hanya ada bila patahan dipakai. */
  laju: { utama: Selang; sejak?: Selang };
  /** Posisi 2020 terhadap kelanjutan tren lama, persen. */
  geser?: Selang;
  /** Selisih garis model terhadap angka BPS, persen dari angka BPS. */
  sisa: { y: number; persen: number }[];
  /** Rata-rata besar selisih, persen. */
  mape: number;
  uji: { dw: number; normal: number; ragam: number; patahan?: number };
  taksir: (y: number) => number;
  prediksi: (y: number) => Selang;
}

const persen = (x: number) => (Math.exp(x) - 1) * 100;
const baris = (y: number, awal: number, patah: number | null) => (patah === null ? [1, y - awal] : [1, y - awal, y >= patah ? 1 : 0, y >= patah ? y - patah : 0]);
const hitung = (t: Titik[], patah: number | null) => ols(t.map((x) => baris(x.y, t[0]!.y, patah)), t.map((x) => Math.log(x.v)));

/** Uji Breusch–Pagan: apakah besar sisaan berubah menurut variabel penjelasnya. */
function breuschPagan(X: number[][], sisa: number[]): number {
  const h = ols(X, sisa.map((e) => e * e));
  return h.jkTotal === 0 ? 1 : pKhi(sisa.length * (1 - h.jkSisa / h.jkTotal), X[0]!.length - 1);
}

export function modelkan(titik: Titik[]): Model {
  const t = titik.toSorted((a, b) => a.y - b.y);
  if (t.length < MIN_TITIK) throw new Error(`Perlu paling sedikit ${MIN_TITIK} tahun data`);
  const [awal, akhir] = [t[0]!.y, t.at(-1)!.y];
  const nSejak = t.filter((x) => x.y >= TAHUN_PATAH).length;
  const nSebelum = t.length - nSejak;
  const patahan: Model['patahan'] = !nSejak ? 'semua-sebelum' : !nSebelum ? 'semua-sejak' : nSejak >= MIN_SISI && nSebelum >= MIN_SISI ? 'dipakai' : 'titik-kurang';
  const patah = patahan === 'dipakai' ? TAHUN_PATAH : null;
  const h = hitung(t, patah);
  const kali = kuantilT(YAKIN, h.df);
  const ragam = h.jkSisa / h.df;
  /** Nilai dan selang kepercayaan untuk kombinasi linear koefisien. */
  const gabungan = (w: number[], tambah = 0): Selang => {
    const nilai = w.reduce((n, x, k) => n + x * h.b[k]!, 0);
    const lebar = kali * Math.sqrt(ragam * (tambah + w.reduce((n, x, i) => n + x * w.reduce((m, z, j) => m + z * h.inv[i]![j]!, 0), 0)));
    return { nilai, bawah: nilai - lebar, atas: nilai + lebar };
  };
  const ubah = (s: Selang, f: (x: number) => number): Selang => ({ nilai: f(s.nilai), bawah: f(s.bawah), atas: f(s.atas) });
  const taksir = (y: number) => Math.exp(baris(y, awal, patah).reduce((n, x, k) => n + x * h.b[k]!, 0));
  const sisa = t.map((x) => ({ y: x.y, persen: (taksir(x.y) / x.v - 1) * 100 }));
  const lurus = patah === null ? null : hitung(t, null);
  const X = t.map((x) => baris(x.y, awal, patah));
  const r2 = 1 - h.jkSisa / h.jkTotal;

  return {
    awal, akhir, titik: t, patahan, r2, df: h.df, sisa, taksir,
    koef: h.b.map((nilai, k) => ({ id: (['a', 'b', 'c', 'd'] as const)[k]!, nilai, se: h.se[k]!, bawah: nilai - kali * h.se[k]!, atas: nilai + kali * h.se[k]!, p: pT(nilai / h.se[k]!, h.df) })),
    r2Adj: 1 - ((1 - r2) * (t.length - 1)) / h.df,
    laju: { utama: ubah(gabungan(patah === null ? [0, 1] : [0, 1, 0, 0]), persen), ...(patah === null ? {} : { sejak: ubah(gabungan([0, 1, 0, 1]), persen) }) },
    ...(patah === null ? {} : { geser: ubah(gabungan([0, 0, 1, 0]), persen) }),
    mape: t.reduce((n, x) => n + Math.abs(taksir(x.y) / x.v - 1), 0) / t.length * 100,
    uji: { dw: durbinWatson(h.sisa), normal: shapiroWilk(h.sisa).p, ragam: breuschPagan(X, h.sisa), ...(lurus ? { patahan: ujiPatahan(lurus, h) } : {}) },
    // Selang prediksi untuk pengamatan baru, dihitung pada skala logaritma lalu dikembalikan ke rupiah.
    prediksi: (y) => ubah(gabungan(baris(y, awal, patah), 1), Math.exp),
  };
}

/** Uji Chow: apakah dua garis menjelaskan data jauh lebih baik daripada satu garis. */
const ujiPatahan = (lurus: HasilOls, patah: HasilOls) => pF((lurus.jkSisa - patah.jkSisa) / 2 / (patah.jkSisa / patah.df), 2, patah.df);

/** Rata-rata selisih bila seluruh rentang dipaksa memakai satu garis. */
export function mapeSatuGaris(titik: Titik[]): number {
  const h = hitung(titik, null);
  return (titik.reduce((n, x, k) => n + Math.abs(Math.exp(h.taksir[k]!) / x.v - 1), 0) / titik.length) * 100;
}

/** Tahun patah yang paling cocok menurut data saja, untuk memeriksa pilihan 2020. */
export function patahTerbaik(titik: Titik[]): number {
  const calon = titik.map((x) => x.y).filter((p) => titik.filter((x) => x.y < p).length >= MIN_SISI && titik.filter((x) => x.y >= p).length >= MIN_SISI);
  return calon.map((p) => ({ p, s: hitung(titik, p).jkSisa })).reduce((m, x) => (x.s < m.s ? x : m)).p;
}

export interface HasilUji { sampai: number; ramal: Selang; nyata: number; persen: number; masuk: boolean }

/** Sembunyikan 3, 2, lalu 1 tahun terakhir; ramal tahun terakhir dari sisanya. Bentuk modelnya harus sama. */
export function ujiRamalan(m: Model): HasilUji[] {
  const target = m.titik.at(-1)!;
  return [3, 2, 1].flatMap((k) => {
    const latih = m.titik.slice(0, -k);
    if (latih.length < MIN_TITIK) return [];
    const x = modelkan(latih);
    if ((x.patahan === 'dipakai') !== (m.patahan === 'dipakai')) return [];
    const ramal = x.prediksi(target.y);
    return [{ sampai: x.akhir, ramal, nyata: target.v, persen: (ramal.nilai / target.v - 1) * 100, masuk: target.v >= ramal.bawah && target.v <= ramal.atas }];
  });
}
