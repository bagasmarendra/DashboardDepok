/**
 * Pemetaan indikator → tabel dinamis BPS.
 *
 * `varId` diambil dari URL tabel resmi BPS (bagian base64, mis. NTIjMg== → "52#2" → var 52).
 * `judul` adalah pengaman: bila judul variabel dari API tidak cocok, tabel itu ditolak lalu dicari
 * lagi lewat daftar variabel. Dengan begitu ID yang berubah tidak pernah menghasilkan angka salah.
 */
import { KECAMATAN } from '../src/lib/kecamatan.ts';
import type { Dimensi } from '../src/types/data.ts';

export interface AturanAmbil {
  indikator: string;
  /** Setiap pola harus cocok dengan salah satu label baris/turunan/periode sel. */
  wajib?: RegExp[];
  /** Pola khusus label baris (vervar). */
  barisPola?: RegExp;
  /** Pola khusus label kolom (turvar). */
  kolomPola?: RegExp;
  /** Sel yang labelnya cocok dibuang. */
  tolak?: RegExp;
  /** "kota": satu nilai untuk domain; "kabkota": baris adalah kabupaten/kota; "kecamatan": baris adalah kecamatan. */
  baris: 'kota' | 'kabkota' | 'kecamatan';
  /** Rincian: dimensi diambil dari label yang cocok dengan pola. */
  dimensi?: Partial<Record<Dimensi, RegExp>>;
  /** Nilai rincian tetap, mis. jenjang = SD untuk tabel khusus SD. */
  tetap?: Partial<Record<Dimensi, string>>;
  /** Faktor pengali menurut satuan dari BPS. */
  skala?: { pola: RegExp; kali: number }[];
  /**
   * Satuan di tabel BPS kadang salah tulis (tertulis ribu, isinya sudah jiwa). Bila hasil kali di luar
   * rentang wajar sedangkan nilai aslinya wajar, pakai nilai asli. Hanya untuk indikator yang kedua
   * kemungkinannya tidak bisa tertukar.
   */
  satuanBisaKeliru?: boolean;
  /** Hanya ambil sel Triwulan I–IV dan catat sebagai rincian `triwulan`. Tanpa ini, sel triwulanan selalu dibuang. */
  triwulan?: boolean;
  /** Label periode, mis. "Agustus". */
  bulan?: string;
}

export interface SumberApi {
  domain: string;
  varId?: number;
  judul: RegExp;
  aturan: AturanAmbil[];
}

const TOTAL = /^(jumlah|total|laki-laki\s*(\+|dan|&)\s*perempuan|kota depok)$/i;
const JK = /^(laki\s*-\s*laki|perempuan)$/i;
const UMUR = /^\d{1,2}\s*(-|–|\+)\s*\d{0,2}/;
const KEC = new RegExp(`^(${KECAMATAN.map((k) => k.nama).join('|')})$`, 'i');
const RIBU_JIWA = [{ pola: /ribu/i, kali: 1000 }];
const KE_RIBU = [{ pola: /^(?!.*ribu).*(jiwa|orang)/i, kali: 0.001 }];
const KE_MILIAR = [
  { pola: /juta/i, kali: 0.001 },
  { pola: /tri?liun/i, kali: 1000 },
];
const DEPOK = '3276';
const JABAR = '3200';
const BANTEN = '3600';
const PUSAT = '0000';

const kab = (indikator: string, lain: Partial<AturanAmbil> = {}): AturanAmbil => ({ indikator, baris: 'kabkota', ...lain });
const PROFESI = /^(dokter|perawat|bidan|farmasi|kesehatan|tenaga|ahli)/i;
const KOTA = /^((kota )?depok|jumlah|total)$/i;
const jenjang = (indikator: string, j: string, kolomPola = /^(jumlah|total|tidak ada)$/i): AturanAmbil => ({ indikator, baris: 'kota', barisPola: KOTA, kolomPola, tetap: { jenjang: j } });
const partisipasi = (indikator: string, kolomPola: RegExp): AturanAmbil[] =>
  ([['SD', /^sd/i], ['SMP', /^smp/i], ['SMA', /^sma/i]] as const).map(([j, barisPola]) => ({ indikator, baris: 'kota', barisPola, kolomPola, tetap: { jenjang: `${j} sederajat` } }));
const sekolah = (varId: number, judul: RegExp, indikator: string, j: string): SumberApi => ({ domain: DEPOK, varId, judul, aturan: [jenjang(indikator, j)] });

export const SUMBER_API: SumberApi[] = [
  // --- BPS Kota Depok
  {
    domain: DEPOK, varId: 333, judul: /jumlah penduduk menurut kecamatan/i,
    aturan: [{ indikator: 'penduduk_kecamatan', baris: 'kota', wajib: [KEC], tolak: JK, dimensi: { kecamatan: KEC }, skala: RIBU_JIWA }],
  },
  {
    domain: DEPOK, varId: 336, judul: /kepadatan penduduk menurut kecamatan/i,
    aturan: [{ indikator: 'kepadatan_kecamatan', baris: 'kota', wajib: [KEC], dimensi: { kecamatan: KEC } }],
  },
  {
    domain: DEPOK, varId: 34, judul: /penduduk menurut kelompok umur dan jenis kelamin/i,
    aturan: [
      { indikator: 'penduduk_umur', baris: 'kota', wajib: [UMUR, JK], dimensi: { umur: UMUR, jk: JK }, skala: RIBU_JIWA },
      { indikator: 'penduduk_jk', baris: 'kota', wajib: [TOTAL, JK], dimensi: { jk: JK }, skala: RIBU_JIWA },
    ],
  },
  {
    domain: DEPOK, varId: 33, judul: /kemiskinan/i,
    aturan: [
      { indikator: 'miskin_persen', baris: 'kota', wajib: [/persentase.*miskin|\bp0\b/i], bulan: 'Maret' },
      { indikator: 'miskin_jumlah', baris: 'kota', wajib: [/^jumlah.*miskin/i], skala: KE_RIBU, bulan: 'Maret' },
      { indikator: 'garis_kemiskinan', baris: 'kota', wajib: [/^garis kemiskinan/i], bulan: 'Maret' },
    ],
  },
  {
    domain: DEPOK, varId: 52, judul: /indeks pembangunan manusia/i,
    aturan: [
      { indikator: 'ipm', baris: 'kota', wajib: [/^(ipm|indeks pembangunan manusia)/i], tolak: /pertumbuhan|sp2010/i },
      { indikator: 'uhh', baris: 'kota', wajib: [/harapan hidup/i], tolak: /pertumbuhan|indeks|sp2010/i },
      { indikator: 'hls', baris: 'kota', wajib: [/harapan lama sekolah/i], tolak: /pertumbuhan|indeks/i },
      { indikator: 'rls', baris: 'kota', wajib: [/rata-rata lama sekolah/i], tolak: /pertumbuhan|indeks/i },
      { indikator: 'pengeluaran', baris: 'kota', wajib: [/pengeluaran/i], tolak: /pertumbuhan|indeks/i },
    ],
  },
  {
    domain: DEPOK, varId: 77, judul: /rumah sakit umum/i,
    aturan: [{ indikator: 'rs_umum', baris: 'kota', wajib: [/^(kota )?depok$|^jumlah$|^total$/i] }],
  },
  {
    domain: DEPOK, varId: 166, judul: /rumah sakit khusus/i,
    aturan: [
      { indikator: 'rs_khusus', baris: 'kota', wajib: [/^(kota )?depok$|^jumlah$|^total$/i] },
      { indikator: 'rs_khusus', baris: 'kota', wajib: [KEC], dimensi: { kecamatan: KEC } },
    ],
  },
  {
    domain: DEPOK, varId: 167, judul: /puskesmas/i,
    aturan: [
      { indikator: 'puskesmas', baris: 'kota', wajib: [/^(kota )?depok$|^jumlah$|^total$/i] },
      { indikator: 'puskesmas', baris: 'kota', wajib: [KEC], dimensi: { kecamatan: KEC } },
    ],
  },
  {
    domain: DEPOK, varId: 165, judul: /tenaga kesehatan/i,
    aturan: [{ indikator: 'nakes', baris: 'kota', barisPola: KOTA, kolomPola: PROFESI, dimensi: { profesi: PROFESI } }],
  },
  { domain: DEPOK, varId: 177, judul: /garis kemiskinan, jumlah/i, aturan: [{ indikator: 'garis_kemiskinan', baris: 'kota', wajib: [/garis kemiskinan/i], bulan: 'Maret' }] },
  { domain: DEPOK, varId: 132, judul: /angka partisipasi murni.*kasar/i, aturan: [...partisipasi('apm', /murni/i), ...partisipasi('apk', /kasar/i)] },
  { domain: DEPOK, varId: 701, judul: /15 tahun ke atas menurut jenis kegiatan/i,
    aturan: [
      { indikator: 'angkatan_kerja', baris: 'kota', barisPola: /^(i\.\s*)?angkatan kerja$/i, kolomPola: TOTAL },
      { indikator: 'bekerja', baris: 'kota', barisPola: /^(1\.\s*)?bekerja$/i, kolomPola: TOTAL },
      { indikator: 'penganggur', baris: 'kota', barisPola: /^(2\.\s*)?pengangguran terbuka$/i, kolomPola: TOTAL },
    ],
  },
  { domain: DEPOK, varId: 211, judul: /inflasi tahun ke tahun/i, aturan: [{ indikator: 'inflasi', baris: 'kota', barisPola: /^umum$/i, kolomPola: /^desember$/i, bulan: 'Desember' }] },
  sekolah(120, /jumlah sekolah.*taman kanak/i, 'sekolah', 'TK'),
  sekolah(121, /jumlah guru.*taman kanak/i, 'guru', 'TK'),
  sekolah(122, /jumlah murid.*taman kanak/i, 'murid', 'TK'),
  sekolah(125, /jumlah sekolah.*sekolah dasar/i, 'sekolah', 'SD'),
  sekolah(126, /jumlah guru sekolah dasar/i, 'guru', 'SD'),
  sekolah(127, /jumlah murid sekolah dasar/i, 'murid', 'SD'),
  sekolah(137, /jumlah sekolah.*menengah pertama/i, 'sekolah', 'SMP'),
  sekolah(138, /jumlah guru.*menengah pertama/i, 'guru', 'SMP'),
  sekolah(139, /jumlah murid.*menengah pertama/i, 'murid', 'SMP'),
  sekolah(143, /jumlah sekolah.*menengah atas/i, 'sekolah', 'SMA'),
  sekolah(144, /jumlah guru.*menengah atas/i, 'guru', 'SMA'),
  sekolah(145, /jumlah murid.*menengah atas/i, 'murid', 'SMA'),
  sekolah(146, /jumlah sekolah.*menengah kejuruan/i, 'sekolah', 'SMK'),
  sekolah(147, /jumlah guru.*menengah kejuruan/i, 'guru', 'SMK'),
  sekolah(148, /jumlah murid.*menengah kejuruan/i, 'murid', 'SMK'),

  // --- BPS Provinsi Jawa Barat: satu tabel berisi Depok dan kota pembanding
  { domain: JABAR, varId: 36, judul: /jumlah penduduk menurut jenis kelamin/i, aturan: [kab('penduduk', { wajib: [/^(jumlah|total|laki-laki\s*(\+|dan)\s*perempuan)$/i], skala: RIBU_JIWA, satuanBisaKeliru: true })] },
  { domain: JABAR, varId: 133, judul: /^jumlah penduduk menurut kabupaten.kota$/i, aturan: [kab('penduduk', { tolak: JK, skala: RIBU_JIWA, satuanBisaKeliru: true })] },
  { domain: JABAR, varId: 411, judul: /^garis kemiskinan menurut kabupaten/i, aturan: [kab('garis_kemiskinan', { bulan: 'Maret' })] },
  { domain: JABAR, varId: 136, judul: /laju pertumbuhan penduduk/i, aturan: [kab('laju_penduduk')] },
  { domain: JABAR, varId: 245, judul: /kepadatan penduduk/i, aturan: [kab('kepadatan')] },
  { domain: JABAR, varId: 73, judul: /tingkat pengangguran terbuka/i, aturan: [kab('tpt', { bulan: 'Agustus' })] },
  { domain: JABAR, varId: 89, judul: /tingkat partisipasi angkatan kerja/i, aturan: [kab('tpak', { bulan: 'Agustus' })] },
  { domain: JABAR, varId: 919, judul: /persentase penduduk miskin/i, aturan: [kab('miskin_persen', { bulan: 'Maret' })] },
  { domain: JABAR, varId: 83, judul: /jumlah penduduk miskin/i, aturan: [kab('miskin_jumlah', { skala: KE_RIBU, bulan: 'Maret' })] },
  { domain: JABAR, varId: 48, judul: /laju pertumbuhan pdrb/i, aturan: [kab('lpe')] },
  { domain: JABAR, varId: 101, judul: /pdrb atas dasar harga konstan/i, aturan: [kab('pdrb_adhk', { skala: KE_MILIAR })] },
  { domain: JABAR, varId: 110, judul: /\] pdrb atas dasar harga berlaku menurut kabupaten/i, aturan: [kab('pdrb_adhb', { skala: KE_MILIAR })] },
  { domain: JABAR, varId: 709, judul: /pdrb per kapita atas dasar harga konstan/i, aturan: [kab('pdrb_kapita_adhk')] },
  { domain: JABAR, varId: 123, judul: /indeks pembangunan manusia.*sp2010/i, aturan: [kab('ipm_sp2010')] },
  { domain: JABAR, judul: /indeks pembangunan manusia(?!.*(jenis kelamin|sp2010)).*(lf|long form)/i, aturan: [kab('ipm')] },
  { domain: JABAR, varId: 875, judul: /umur harapan hidup.*long form/i, aturan: [kab('uhh', { tolak: JK })] },
  { domain: JABAR, varId: 952, judul: /angka partis?i?pasi sekolah/i, aturan: [kab('aps', { wajib: [UMUR], dimensi: { umur: UMUR } })] },
  { domain: JABAR, varId: 189, judul: /rata-rata lama sekolah/i, aturan: [kab('rls_jk', { wajib: [JK], dimensi: { jk: JK } })] },

  // --- Kota Tangerang Selatan berada di Banten
  { domain: BANTEN, varId: 157, judul: /tingkat pengangguran terbuka/i, aturan: [kab('tpt', { bulan: 'Agustus' })] },
  { domain: BANTEN, varId: 145, judul: /jumlah penduduk miskin/i, aturan: [kab('miskin_jumlah', { skala: KE_RIBU, bulan: 'Maret' })] },
  { domain: BANTEN, varId: 313, judul: /^laju pertumbuhan pdrb adhk menurut kab/i, aturan: [kab('lpe')] },
  { domain: BANTEN, varId: 311, judul: /^pdrb adhb menurut kabupaten/i, aturan: [kab('pdrb_adhb', { skala: KE_MILIAR })] },
  { domain: BANTEN, varId: 312, judul: /^pdrb adhk menurut kabupaten/i, aturan: [kab('pdrb_adhk', { skala: KE_MILIAR })] },
  { domain: BANTEN, varId: 235, judul: /^pdrb perkapita atas dasar harga konstan.*kabupaten/i, aturan: [kab('pdrb_kapita_adhk')] },
  { domain: BANTEN, varId: 156, judul: /angkatan kerja \(tpak\) menurut kabupaten.kota di/i, aturan: [kab('tpak', { bulan: 'Agustus' })] },
  { domain: BANTEN, varId: 519, judul: /^indeks pembangunan manusia.*long form/i, aturan: [kab('ipm', { tolak: JK })] },
  { domain: BANTEN, varId: 520, judul: /^umur harapan hidup.*long form/i, aturan: [kab('uhh', { tolak: JK })] },
  { domain: BANTEN, varId: 80, judul: /partisipasi sekolah.*kabupaten.kota dan kelompok umur/i, aturan: [kab('aps', { wajib: [UMUR], dimensi: { umur: UMUR } })] },
  { domain: BANTEN, varId: 521, judul: /^jumlah penduduk menurut kabupaten.kota dan jenis kelamin/i, aturan: [kab('penduduk', { kolomPola: /^(jumlah|total|laki\s*-\s*laki\s*(\+|dan)\s*perempuan)$/i, skala: RIBU_JIWA, satuanBisaKeliru: true })] },
  { domain: BANTEN, varId: 109, judul: /^kepadatan penduduk menurut kabupaten/i, aturan: [kab('kepadatan')] },
  { domain: BANTEN, varId: 144, judul: /^laju pertumbuhan penduduk menurut kabupaten/i, aturan: [kab('laju_penduduk')] },
  { domain: PUSAT, varId: 621, judul: /persentase penduduk miskin.*kabupaten/i, aturan: [kab('miskin_persen', { bulan: 'Maret' })] },
];

export const NAMA_DOMAIN: Record<string, { nama: string; situs: string }> = {
  [DEPOK]: { nama: 'BPS Kota Depok', situs: 'https://depokkota.bps.go.id' },
  [JABAR]: { nama: 'BPS Provinsi Jawa Barat', situs: 'https://jabar.bps.go.id' },
  [BANTEN]: { nama: 'BPS Provinsi Banten', situs: 'https://banten.bps.go.id' },
  [PUSAT]: { nama: 'BPS Republik Indonesia', situs: 'https://www.bps.go.id' },
};
