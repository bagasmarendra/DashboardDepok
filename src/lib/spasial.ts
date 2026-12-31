/** Perhitungan peta kecamatan: lapisan data, kelas warna, dan insight. Tidak ada angka yang ditulis tangan di sini. */
import type { Indikator, Observasi, Sumber } from '../types/data.ts';
import type { DatasetKecamatan, IndikatorKecamatan, PetaBatas, SifatBatas } from '../types/spasial.ts';
import { angka, teksNilai } from './format.ts';
import { insightTren } from './insight.ts';
import { KECAMATAN, KODE_DEPOK, namaKecamatan } from './kecamatan.ts';

/** Apa yang sedang diwarnai di peta. */
export interface Lapisan {
  id: string;
  rinci?: string | undefined;
  /** Dihitung per 10.000 penduduk. */
  per?: boolean;
}

export interface Nilai extends Observasi {
  /** Semua tabel BPS yang dipakai; lebih dari satu bila angkanya dihitung dashboard. */
  sumber: string[];
}

const PER = 10_000;
const kecil = (s: string) => (/^[A-Z]{2}/.test(s) ? s : s[0]!.toLowerCase() + s.slice(1));
const daftarNama = (n: string[]) => (n.length < 2 ? (n[0] ?? '') : n.length === 2 ? n.join(' dan ') : `${n.slice(0, -1).join(', ')}, dan ${n.at(-1)}`);

export class DataSpasial {
  readonly data: DatasetKecamatan;
  readonly peta: PetaBatas;
  private readonly ind: Map<string, IndikatorKecamatan>;
  private readonly deret = new Map<string, Observasi[]>();
  private readonly batas: Map<string, SifatBatas>;

  constructor(data: DatasetKecamatan, peta: PetaBatas) {
    this.data = data;
    this.peta = peta;
    this.ind = new Map(data.indikator.map((i) => [i.id, i]));
    this.batas = new Map(peta.features.map((f) => [f.properties.kode, f.properties]));
    for (const o of data.observasi) {
      const k = `${o.i}|${o.r}|${Object.values(o.d ?? {})[0] ?? ''}`;
      this.deret.set(k, [...(this.deret.get(k) ?? []), o]);
    }
  }

  indikator(id: string): IndikatorKecamatan | undefined {
    return this.ind.get(id);
  }

  /** Indikator yang bisa dipilih di peta. */
  pilihan(): IndikatorKecamatan[] {
    return this.data.indikator.filter((i) => !i.profil);
  }

  sumber(id: string): Sumber {
    return this.data.sumber[id]!;
  }

  tetangga(kode: string): string[] {
    return this.batas.get(kode)?.tetangga ?? [];
  }

  /** Lengkapi pilihan pengguna dengan nilai bawaan yang sah untuk indikator ini. */
  rapikan(l: Lapisan): Lapisan {
    const i = this.ind.get(l.id)!;
    const p = i.rincian?.pilihan;
    const bawaan = p?.includes('SD') ? 'SD' : p?.includes('Perawat') ? 'Perawat' : p?.[0];
    return { id: l.id, rinci: p ? (l.rinci && p.includes(l.rinci) ? l.rinci : bawaan) : undefined, per: !!(l.per && i.perPenduduk) };
  }

  private mentah(id: string, r: string, rinci?: string): Observasi[] {
    return this.deret.get(`${id}|${r}|${rinci ?? ''}`) ?? [];
  }

  /** Bagi dua deret hanya pada tahun yang dimiliki keduanya. */
  private bagi(a: Nilai[], b: Observasi[], kali: number, id: string, n: string): Nilai[] {
    // Nomor potongan naik setiap dasar perhitungan salah satu deret berubah.
    const potongan = (s: Observasi[], y: number) => s.filter((o) => o.putus && o.y <= y).length;
    let lalu: number | undefined;
    return a.flatMap((o) => {
      const q = b.find((x) => x.y === o.y);
      if (!q || q.v <= 0) return [];
      const p = potongan(a, o.y) * 100 + potongan(b, o.y);
      const putus = lalu !== undefined && lalu !== p;
      lalu = p;
      const { putus: _p, n: _n, ...dasar } = o;
      return [{ ...dasar, i: id, v: Number(((o.v / q.v) * kali).toFixed(4)), sumber: [...new Set([...o.sumber, q.s])], n, ...(putus ? { putus: true } : {}) }];
    });
  }

  /** Deret waktu satu wilayah untuk lapisan ini. */
  seri(l: Lapisan, r: string): Nilai[] {
    const i = this.ind.get(l.id);
    if (!i) return [];
    const dasar = (id: string): Nilai[] => this.mentah(id, r, l.rinci).map((o) => ({ ...o, sumber: [o.s] }));
    let s = i.turunan
      ? this.bagi(dasar(i.turunan.pembilang), this.mentah(i.turunan.penyebut, r, l.rinci), i.turunan.kali, i.id, 'Dihitung dashboard dari dua angka BPS pada tahun yang sama.')
      : dasar(i.id);
    if (l.per) s = this.bagi(s, this.mentah('kec_penduduk', r), PER, i.id, 'Dihitung dashboard: angka BPS dibagi jumlah penduduk BPS pada tahun yang sama, dikali 10.000.');
    return s;
  }

  /** Nilai semua kecamatan pada satu tahun, dari yang terbesar. */
  pada(l: Lapisan, tahun: number): Nilai[] {
    return KECAMATAN.flatMap((k) => this.seri(l, k.kode).filter((o) => o.y === tahun)).sort((a, b) => b.v - a.v);
  }

  satu(l: Lapisan, r: string, tahun: number): Nilai | undefined {
    return this.seri(l, r).find((o) => o.y === tahun);
  }

  semua(l: Lapisan): Nilai[] {
    return KECAMATAN.flatMap((k) => this.seri(l, k.kode));
  }

  /** Hanya tahun yang benar-benar punya data kecamatan. */
  tahun(l: Lapisan): number[] {
    return [...new Set(this.semua(l).map((o) => o.y))].sort((a, b) => a - b);
  }

  /** Rentang tahun seluruh data peta, untuk sumbu Time Travel yang sama di semua indikator. */
  rentang(): [number, number] {
    const y = this.data.observasi.map((o) => o.y);
    return [Math.min(...y), Math.max(...y)];
  }

  /** Indikator dengan nama dan satuan sesuai rincian serta ukuran yang dipilih. */
  tampil(l: Lapisan): Indikator & Pick<IndikatorKecamatan, 'turunan' | 'rincian'> {
    const i = this.ind.get(l.id)!;
    let nama = i.nama;
    if (l.rinci && i.rincian?.dimensi === 'jenjang') nama = `${i.nama} ${l.rinci}`;
    if (l.rinci && i.rincian?.dimensi === 'profesi') nama = `${/^(farmasi|kesehatan)/i.test(l.rinci) ? 'Tenaga ' : ''}${/^(farmasi|kesehatan)/i.test(l.rinci) ? l.rinci.toLowerCase() : l.rinci[0]! + l.rinci.slice(1).toLowerCase()}`;
    const dasar = { ...i, nama } as Indikator & Pick<IndikatorKecamatan, 'turunan' | 'rincian'>;
    if (!l.per) return dasar;
    return { ...dasar, nama: `${nama} per 10.000 penduduk`, satuan: `${i.satuan} per 10.000 penduduk`, desimal: 1, sifat: 'rasio', wajar: [0, PER] };
  }
}

/* ---------- Kelas warna ---------- */

export interface Kelas {
  /** Batas bawah kelas ke-1, ke-2, dst. (kelas ke-0 tidak punya batas bawah). */
  batas: number[];
  warna: string[];
  label: string[];
}

/** Satu warna, terang ke gelap. Oranye muda khusus nilai di bawah nol. */
export const BIRU_KELAS = ['#84b9f3', '#5599ea', '#2f78cf', '#1a559f', '#0c3068'];
export const WARNA_NEGATIF = '#f7c9ae';
export const WARNA_KOSONG = '#e3e7ec';

/** Pembagian alami (Jenks): anggota sekelas sedekat mungkin, antarkelas sejauh mungkin. Hasil: indeks awal tiap kelas. */
function jenks(x: number[], k: number): number[] {
  const n = x.length;
  const kum = [0];
  const kum2 = [0];
  x.forEach((v, i) => (kum.push(kum[i]! + v), kum2.push(kum2[i]! + v * v)));
  const ragam = (a: number, b: number) => kum2[b]! - kum2[a]! - (kum[b]! - kum[a]!) ** 2 / (b - a);
  let biaya = Array.from({ length: n + 1 }, (_, j) => (j ? ragam(0, j) : 0));
  const potong: number[][] = [];
  for (let c = 1; c < k; c++) {
    const baru = Array<number>(n + 1).fill(Infinity);
    const asal = Array<number>(n + 1).fill(0);
    for (let j = c + 1; j <= n; j++)
      for (let m = c; m < j; m++) {
        // Nilai yang sama tidak boleh terbelah ke dua kelas.
        if (x[m] === x[m - 1]) continue;
        const b = biaya[m]! + ragam(m, j);
        if (b < baru[j]!) (baru[j] = b), (asal[j] = m);
      }
    potong.push(asal);
    biaya = baru;
  }
  const awal: number[] = [];
  for (let c = k - 2, j = n; c >= 0; c--) awal.unshift((j = potong[c]![j]!));
  return awal;
}

/** Angka paling bulat di dalam rentang (bawah, atas]. */
export function bulat(bawah: number, atas: number): number {
  for (let p = Math.ceil(Math.log10(Math.max(Math.abs(bawah), Math.abs(atas), 1e-6))); p > -8; p--)
    for (const m of [5, 2, 1]) {
      const langkah = m * 10 ** p;
      const v = Number((Math.floor(atas / langkah + 1e-9) * langkah).toPrecision(12));
      if (v > bawah && v <= atas) return v;
    }
  return atas;
}

/** Kelas dihitung dari semua tahun sekaligus, sehingga warna yang sama berarti nilai yang sama di setiap tahun. */
export function hitungKelas(i: Pick<Indikator, 'desimal' | 'satuan'>, nilai: number[]): Kelas {
  const t = (v: number) => angka(v, i.desimal) + (i.satuan === '%' ? '%' : '');
  const unik = [...new Set(nilai)].sort((a, b) => a - b);
  if (!unik.length) return { batas: [], warna: [], label: [] };
  const ambil = (n: number) => (n === 1 ? [BIRU_KELAS[2]!] : Array.from({ length: n }, (_, k) => BIRU_KELAS[Math.round((k * 4) / (n - 1))]!));
  if (unik.length <= 5) return { batas: unik.slice(1), warna: ambil(unik.length), label: unik.map(t) };

  const urut = nilai.toSorted((a, b) => a - b);
  const negatif = urut.filter((v) => v < 0);
  const positif = urut.slice(negatif.length);
  const k = Math.min(negatif.length ? 4 : 5, new Set(positif).size);
  const potong = k > 1 ? jenks(positif, k).map((m) => bulat(positif[m - 1]!, positif[m]!)) : [];
  const batas = negatif.length && positif.length ? [0, ...potong] : potong;
  // Desimal label mengikuti batasnya bila batas lebih halus daripada angka yang ditampilkan.
  const d = Math.max(0, ...batas.map((b) => (String(b).split('.')[1] ?? '').length));
  const tb = (v: number) => angka(v, d) + (i.satuan === '%' ? '%' : '');
  // Hitungan kecil ditulis pas ("2 – 3", bukan "2 – 4") karena nilainya selalu bilangan bulat.
  const pas = i.desimal === 0 && batas.at(-1)! < 1000 && nilai.every(Number.isInteger);
  const antara = (a: number, b: number) => (!pas ? `${tb(a)} – ${tb(b)}` : b - 1 === a ? tb(a) : `${tb(a)} – ${tb(b - 1)}`);
  const label = Array.from({ length: batas.length + 1 }, (_, n) => (n === 0 ? (pas ? antara(unik[0]!, batas[0]!) : `Di bawah ${tb(batas[0]!)}`) : n === batas.length ? (pas && unik.at(-1) === batas[n - 1] ? tb(batas[n - 1]!) : `${tb(batas[n - 1]!)} ke atas`) : antara(batas[n - 1]!, batas[n]!)));
  return { batas, warna: negatif.length ? [WARNA_NEGATIF, ...ambil(k)] : ambil(k), label };
}

export const nomorKelas = (k: Kelas, v: number) => k.batas.filter((b) => v >= b).length;

/* ---------- Insight ---------- */

const urutan = (daftar: Nilai[], v: number) => daftar.filter((o) => o.v > v).length + 1;

/** Apakah sekumpulan kecamatan tersambung lewat batas bersama? */
export function bersambung(d: DataSpasial, kode: string[]): boolean {
  const sisa = new Set(kode);
  const antre = [kode[0]!];
  while (antre.length) {
    const k = antre.pop()!;
    if (!sisa.delete(k)) continue;
    antre.push(...d.tetangga(k).filter((t) => sisa.has(t)));
  }
  return sisa.size === 0;
}

const beda = (i: Indikator, v: number) => {
  const mutlak = angka(Math.abs(v), i.satuan === '%' ? 2 : i.desimal);
  return i.satuan === '%' ? `${mutlak} poin` : `${mutlak} ${i.satuan}`;
};

/** Untuk kalimat: "per 10.000 penduduk" cukup disebut sekali, di nama indikatornya. */
const untukTeks = (d: DataSpasial, l: Lapisan) => {
  const i = d.tampil(l);
  return { ...i, satuan: i.satuan.replace(' per 10.000 penduduk', '') };
};

/** Gambaran satu kota untuk lapisan dan tahun yang sedang dilihat. */
export function insightPeta(d: DataSpasial, l: Lapisan, tahun: number): string[] {
  const i = untukTeks(d, l);
  const n = d.pada(l, tahun);
  if (n.length < 2) return [];
  const jumlah = i.sifat === 'jumlah';
  const [atas, bawah] = [n[0]!.v, n.at(-1)!.v];
  const nama = (v: number) => n.filter((o) => o.v === v).map((o) => namaKecamatan(o.r));
  const kal: string[] = [];
  if (atas === bawah) return [`Pada ${tahun}, ${kecil(i.nama)} di semua kecamatan yang tercatat sama, yaitu ${teksNilai(i, atas)}.`];

  const sebut = (v: number) => (nama(v).length > 4 ? `${nama(v).length} kecamatan` : daftarNama(nama(v)));
  const kali = bawah > 0 && atas / bawah >= 1.5 ? ` Angka tertinggi ${angka(atas / bawah, 1)} kali angka terendah.` : '';
  kal.push(`Pada ${tahun}, ${kecil(i.nama)} ${jumlah ? 'terbanyak' : 'tertinggi'} ada di ${sebut(atas)} (${teksNilai(i, atas)}) dan ${jumlah ? 'paling sedikit' : 'terendah'} di ${sebut(bawah)} (${teksNilai(i, bawah)}).${kali}`);

  // Pola ruang: tiga teratas hanya disebut bila batasnya tegas (tidak seri dengan urutan keempat).
  if (n.length > 6 && n[2]!.v > n[3]!.v) {
    const tiga = n.slice(0, 3);
    const total = n.reduce((s, o) => s + o.v, 0);
    const bagian = jumlah && n.length === KECAMATAN.length ? ` mencakup ${angka((tiga.reduce((s, o) => s + o.v, 0) / total) * 100, 1)}% dari total kota dan` : '';
    kal.push(`Tiga ${jumlah ? 'terbanyak' : 'tertinggi'}, yaitu ${daftarNama(tiga.map((o) => namaKecamatan(o.r)))},${bagian} ${bersambung(d, tiga.map((o) => o.r)) ? 'membentuk satu kawasan yang bersambung' : 'tidak berada di satu kawasan yang bersambung'}.`);
  }

  const pasangan = n.map((o) => {
    const s = d.seri(l, o.r);
    const k = s.findIndex((x) => x.y === tahun);
    return { o, lalu: s[k - 1] };
  }).filter((x): x is { o: Nilai; lalu: Nilai } => !!x.lalu);
  if (pasangan.length > 1) {
    const y0 = pasangan[0]!.lalu.y;
    const sama = pasangan.filter((p) => p.lalu.y === y0);
    if (sama.some((p) => p.o.putus)) kal.push(`Angka ${tahun} tidak dibandingkan dengan ${y0} karena dasar perhitungannya berbeda.`);
    else {
      const naik = sama.filter((p) => p.o.v > p.lalu.v);
      const turun = sama.filter((p) => p.o.v < p.lalu.v);
      const terbesar = sama.toSorted((a, b) => Math.abs(b.o.v - b.lalu.v) - Math.abs(a.o.v - a.lalu.v))[0]!;
      const selisih = terbesar.o.v - terbesar.lalu.v;
      if (!naik.length && !turun.length) kal.push(`Dibanding ${y0}, tidak ada kecamatan yang angkanya berubah.`);
      else {
        const rasio = Math.max(terbesar.o.v, terbesar.lalu.v) / Math.min(terbesar.o.v, terbesar.lalu.v);
        const hati = rasio > 2 && Math.abs(selisih) >= 10 ? ' Perubahan sebesar itu sebaiknya dicek ke tabel sumbernya sebelum disimpulkan.' : '';
        const arah = !turun.length ? `${naik.length} kecamatan naik dan tidak ada yang turun` : !naik.length ? `${turun.length} kecamatan turun dan tidak ada yang naik` : `${naik.length} kecamatan naik dan ${turun.length} turun`;
        kal.push(`Dibanding ${y0}, ${arah}. Perubahan terbesar ada di ${namaKecamatan(terbesar.o.r)}, ${selisih > 0 ? 'naik' : 'turun'} ${beda(i, selisih)}.${hati}`);
      }
    }
  }
  return kal;
}

/** Posisi satu kecamatan di antara semua kecamatan dan di antara tetangganya. */
export function insightKecamatan(d: DataSpasial, l: Lapisan, tahun: number, r: string): string[] {
  const i = untukTeks(d, l);
  const n = d.pada(l, tahun);
  const o = n.find((x) => x.r === r);
  const nama = namaKecamatan(r);
  if (!o) return [];
  const kal: string[] = [];
  const kota = d.satu(l, KODE_DEPOK, tahun);
  const ke = urutan(n, o.v);
  const seri = n.filter((x) => x.v === o.v).length > 1 ? ' (bersama kecamatan lain dengan nilai sama)' : '';
  const posisi = ke === 1 ? 'yang tertinggi' : n.every((x) => x.v >= o.v) ? 'yang terendah' : `urutan ke-${ke}`;
  const lawanKota = !kota ? '' : i.sifat === 'jumlah' ? (o.v === 0 ? '' : ` Ini ${angka((o.v / kota.v) * 100, 1)}% dari total kota.`) : o.v === kota.v ? ' Nilainya sama dengan angka Kota Depok.' : ` Nilainya ${o.v > kota.v ? 'di atas' : 'di bawah'} angka Kota Depok (${teksNilai(i, kota.v)}).`;
  kal.push(`Pada ${tahun}, ${kecil(i.nama)} ${nama} ${teksNilai(i, o.v)}, ${posisi}${seri} dari ${n.length} kecamatan yang tercatat.${lawanKota}`);

  const sekitar = d.tetangga(r).flatMap((t) => n.find((x) => x.r === t) ?? []);
  if (sekitar.length) {
    const lebih = sekitar.filter((t) => o.v > t.v).length;
    const daftar = daftarNama(sekitar.map((t) => namaKecamatan(t.r)));
    kal.push(sekitar.length === 1
      ? `${o.v === sekitar[0]!.v ? 'Sama dengan' : o.v > sekitar[0]!.v ? 'Lebih tinggi daripada' : 'Lebih rendah daripada'} ${daftar}, satu-satunya kecamatan yang berbatasan langsung.`
      : `Angkanya lebih tinggi daripada ${lebih === sekitar.length ? `semua kecamatan yang berbatasan langsung (${daftar})` : `${lebih} dari ${sekitar.length} kecamatan yang berbatasan langsung (${daftar})`}.`.replace('lebih tinggi daripada 0 dari', 'tidak lebih tinggi daripada satu pun dari'));
  }
  return kal;
}

export const insightRiwayat = (d: DataSpasial, l: Lapisan, r: string) => insightTren(untukTeks(d, l), d.seri(l, r), namaKecamatan(r));

/** Perbandingan dua kecamatan pada satu lapisan dan tahun. */
export function insightDua(d: DataSpasial, l: Lapisan, tahun: number, a: string, b: string): string {
  const i = untukTeks(d, l);
  const [x, y] = [d.satu(l, a, tahun), d.satu(l, b, tahun)];
  if (!x || !y) return `Data ${tahun} untuk ${namaKecamatan(!x ? a : b)} belum tersedia, jadi keduanya tidak bisa dibandingkan.`;
  if (x.v === y.v) return `Pada ${tahun}, ${kecil(i.nama)} ${namaKecamatan(a)} dan ${namaKecamatan(b)} sama, yaitu ${teksNilai(i, x.v)}.`;
  const [t, s] = x.v > y.v ? [x, y] : [y, x];
  const dekat = d.tetangga(a).includes(b) ? ' Kedua kecamatan ini berbatasan langsung.' : '';
  return `Pada ${tahun}, ${kecil(i.nama)} ${namaKecamatan(t.r)} lebih tinggi ${beda(i, t.v - s.v)} daripada ${namaKecamatan(s.r)}.${dekat}`;
}

