import type { Dataset, Dimensi, Indikator, Observasi, Sumber } from '../types/data.ts';

export const DEPOK = '3276';
export const JABAR = '3200';

/** Indeks di atas dataset agar komponen cukup bertanya "nilai X untuk wilayah Y tahun Z". */
export class Gudang {
  readonly data: Dataset;
  private readonly ind: Map<string, Indikator>;
  private readonly polos = new Map<string, Observasi[]>();
  private readonly rinciMap = new Map<string, Observasi[]>();

  constructor(data: Dataset) {
    this.data = data;
    this.ind = new Map(data.indikator.map((i) => [i.id, i]));
    for (const o of data.observasi) {
      const peta = o.d ? this.rinciMap : this.polos;
      const k = `${o.i}|${o.r}`;
      peta.set(k, [...(peta.get(k) ?? []), o]);
    }
    for (const l of this.polos.values()) l.sort((a, b) => a.y - b.y);
  }

  indikator(id: string): Indikator {
    const i = this.ind.get(id);
    if (!i) throw new Error(`Indikator "${id}" tidak ada di dataset`);
    return i;
  }

  sumber(o: Observasi): Sumber {
    return this.data.sumber[o.s]!;
  }

  wilayah(kode: string): string {
    return this.data.wilayah[kode] ?? kode;
  }

  /** Deret waktu satu wilayah, terurut menurut tahun. */
  seri(id: string, r = DEPOK): Observasi[] {
    return this.polos.get(`${id}|${r}`) ?? [];
  }

  /** Nilai pada tahun tertentu; null berarti tahun terbaru yang tersedia. */
  pada(id: string, tahun: number | null, r = DEPOK): Observasi | undefined {
    const s = this.seri(id, r);
    return tahun === null ? s.at(-1) : s.find((o) => o.y === tahun);
  }

  /** Deret dipecah di setiap perubahan dasar perhitungan, sehingga isi tiap potongan sebanding. */
  static potong(seri: Observasi[]): Observasi[][] {
    const hasil: Observasi[][] = [];
    for (const o of seri) {
      if (o.putus || !hasil.length) hasil.push([]);
      hasil.at(-1)!.push(o);
    }
    return hasil;
  }

  /** Potongan sebanding yang paling panjang; bila sama panjang, yang terbaru. */
  sebanding(id: string, r = DEPOK): Observasi[] {
    return Gudang.potong(this.seri(id, r)).reduce((m, x) => (x.length >= m.length ? x : m), []);
  }

  /** Nilai sebelum tahun `o` pada deret yang sama, bila memang sebanding. */
  sebelum(o: Observasi): Observasi | undefined {
    if (o.putus) return undefined;
    return this.seri(o.i, o.r).findLast((x) => x.y < o.y);
  }

  /** Data terperinci yang memiliki persis dimensi `dims` pada satu tahun. */
  rinci(id: string, dims: Dimensi[], tahun: number | null, r = DEPOK): Observasi[] {
    const cocok = this.semuaRinci(id, dims, r);
    const y = tahun ?? Math.max(...cocok.map((o) => o.y));
    return cocok.filter((o) => o.y === y);
  }

  semuaRinci(id: string, dims: Dimensi[], r = DEPOK): Observasi[] {
    return (this.rinciMap.get(`${id}|${r}`) ?? []).filter((o) => {
      const ada = Object.keys(o.d!);
      return ada.length === dims.length && dims.every((d) => ada.includes(d));
    });
  }

  /** Semua observasi suatu indikator, untuk tabel detail dan unduhan. */
  semua(id: string): Observasi[] {
    return this.data.observasi.filter((o) => o.i === id);
  }

  tahunUntuk(id: string, r = DEPOK): number[] {
    return [...new Set([...this.seri(id, r), ...(this.rinciMap.get(`${id}|${r}`) ?? [])].map((o) => o.y))].sort((a, b) => a - b);
  }

  /** Tahun yang bisa dipilih di filter: tahun yang punya data Depok. */
  daftarTahun(): number[] {
    return [...new Set(this.data.observasi.filter((o) => o.r === DEPOK).map((o) => o.y))].sort((a, b) => b - a);
  }

  /** Kapan data terakhir diambil dari sumbernya. */
  terakhirDiperbarui(): string {
    return Object.values(this.data.sumber).reduce((m, s) => (s.diakses > m ? s.diakses : m), '');
  }
}
