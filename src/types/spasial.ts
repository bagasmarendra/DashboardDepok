/** Kontrak data peta kecamatan. Geografi dan statistik disimpan terpisah, dihubungkan lewat kode wilayah BPS. */
import type { Dataset, Indikator } from './data.ts';

export interface SifatBatas {
  kode: string;
  kemendagri: string;
  nama: string;
  /** km², dihitung dari poligon BIG */
  luas: number;
  /** titik di dalam poligon untuk label: [lintang, bujur] */
  titik: [number, number];
  /** kode kecamatan yang berbatasan langsung */
  tetangga: string[];
}

export interface PetaBatas {
  type: 'FeatureCollection';
  sumber: { penerbit: string; judul: string; edisi: string; url: string; diakses: string };
  features: {
    type: 'Feature';
    properties: SifatBatas;
    geometry: { type: 'Polygon'; coordinates: number[][][] } | { type: 'MultiPolygon'; coordinates: number[][][][] };
  }[];
}

/** Indikator tingkat kecamatan. */
export interface IndikatorKecamatan extends Omit<Indikator, 'kategori'> {
  kategori: 'demografi' | 'pendidikan' | 'kesehatan' | 'ekonomi' | 'sosial';
  /** Rincian yang bisa dipilih, mis. jenjang sekolah. */
  rincian?: { dimensi: 'jenjang' | 'profesi'; pilihan: string[] };
  /** Masuk akal dihitung per 10.000 penduduk. */
  perPenduduk?: boolean;
  /** Dihitung dashboard dari dua tabel BPS pada tahun yang sama: pembilang / penyebut × kali. */
  turunan?: { pembilang: string; penyebut: string; kali: number };
  /** Hanya profil wilayah, tidak ditawarkan sebagai lapisan peta. */
  profil?: boolean;
}

export type DatasetKecamatan = Omit<Dataset, 'indikator'> & { indikator: IndikatorKecamatan[] };
