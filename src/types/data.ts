/** Kontrak data bersama antara pipeline (Node) dan antarmuka (React). */

export type KategoriId = 'demografi' | 'ekonomi' | 'sosial' | 'pendidikan' | 'kesehatan' | 'kerja';

export interface Indikator {
  id: string;
  kategori: KategoriId;
  /** Nama singkat untuk kartu dan legenda. */
  nama: string;
  /** Istilah resmi BPS. */
  resmi: string;
  /** Penjelasan untuk pembaca awam. */
  definisi: string;
  satuan: string;
  desimal: number;
  /** Arah yang dianggap membaik; "netral" bila tidak bisa dinilai baik/buruk. */
  arah: 'naik' | 'turun' | 'netral';
  /** "jumlah" bergantung pada besar wilayah, jadi tidak adil dibandingkan dengan total provinsi. */
  sifat: 'jumlah' | 'rasio';
  /** Rentang wajar; nilai di luar ini ditolak saat pengambilan data. */
  wajar: [number, number];
  /** Tahun mulai berlakunya dasar perhitungan baru, beserta alasannya. Deret diputus di tahun itu. */
  putus?: Record<string, string>;
  /** Catatan metodologi yang harus ikut tampil. */
  catatan?: string;
  /** Tabel resmi untuk dirujuk saat data belum tersedia. */
  tabel?: string;
}

export interface Sumber {
  id: string;
  judul: string;
  url: string;
  penerbit: string;
  /** api = diambil langsung dari WebAPI BPS; kutipan = disalin dari tabel/rilis resmi BPS. */
  jenis: 'api' | 'kutipan';
  /** Kapan nilai diambil/dikutip (ISO). */
  diakses: string;
  /** Tanggal pembaruan tabel menurut BPS, bila tersedia. */
  diperbarui?: string;
}

export type Dimensi = 'jk' | 'umur' | 'kecamatan' | 'sektor' | 'jenjang' | 'status' | 'profesi' | 'triwulan';

export interface Observasi {
  /** id indikator */
  i: string;
  /** kode wilayah BPS */
  r: string;
  /** tahun */
  y: number;
  /** nilai */
  v: number;
  /** id sumber */
  s: string;
  /** label periode bila bukan sekadar tahun, mis. "Agustus 2025" */
  p?: string;
  /** rincian */
  d?: Partial<Record<Dimensi, string>>;
  /** catatan khusus nilai ini */
  n?: string;
  /** Dasar perhitungan berbeda dari tahun-tahun sebelumnya: jangan dihitung perubahannya. */
  putus?: boolean;
}

export interface StatusApi {
  /** belum-dikonfigurasi: kunci API belum dipasang sehingga API belum pernah dipanggil. */
  status: 'belum-dikonfigurasi' | 'berhasil' | 'sebagian' | 'gagal';
  percobaanTerakhir?: string;
  suksesTerakhir?: string;
  pesan?: string;
  masalah: { sumber: string; pesan: string }[];
  /** Perbedaan antara nilai API dan kutipan awal, untuk audit. */
  selisih: { indikator: string; wilayah: string; tahun: number; api: number; kutipan: number }[];
}

export interface Dataset {
  versi: 1;
  dibuat: string;
  api: StatusApi;
  wilayah: Record<string, string>;
  indikator: Indikator[];
  sumber: Record<string, Sumber>;
  observasi: Observasi[];
}

/** Berkas hasil pengambilan API, disimpan di repo sebagai cache terakhir yang valid. */
export interface CacheApi {
  status: Omit<StatusApi, 'selisih'>;
  sumber: Record<string, Sumber>;
  observasi: Observasi[];
}
