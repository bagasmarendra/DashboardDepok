/**
 * Tabel BPS Kota Depok yang dirinci per kecamatan, untuk peta Depok Spatial Intelligence.
 * Baris tabel dikenali dari nomor wilayah BPS; nama hanya dipakai sebagai pemeriksaan kedua (lihat kodeKecamatan).
 */
import type { AturanAmbil, SumberApi } from './sources.ts';

const DEPOK = '3276';
/** Kolom yang memuat jumlah seluruhnya. BPS menulis "Tidak ada" bila tabel tidak punya kolom rincian. */
const SEMUA = /^(jumlah|total|tidak ada|laki\s*-\s*laki\s*(\+|dan)\s*perempuan)$/i;

const tabel = (varId: number, judul: RegExp, indikator: string, lain: Partial<AturanAmbil> = {}): SumberApi => ({
  domain: DEPOK, varId, judul, aturan: [{ indikator, baris: 'kecamatan', kolomPola: SEMUA, ...lain }],
});
const sekolah = (jenjang: string, nama: RegExp, [s, g, m]: [number[], number, number]): SumberApi[] => {
  const pola = (awal: string) => new RegExp(`^jumlah ${awal}.*${nama.source}.*menurut kecamatan`, 'i');
  const tetap = { tetap: { jenjang } };
  return [...s.map((v) => tabel(v, pola('sekolah'), 'kec_sekolah', tetap)), tabel(g, pola('guru'), 'kec_guru', tetap), tabel(m, pola('murid'), 'kec_murid', tetap)];
};

export const SUMBER_KECAMATAN: SumberApi[] = [
  tabel(333, /^jumlah penduduk menurut kecamatan di kota depok$/i, 'kec_penduduk'),
  tabel(30, /jumlah penduduk menurut kecamatan dan jenis kelamin/i, 'kec_penduduk'),
  tabel(336, /^kepadatan penduduk menurut kecamatan/i, 'kec_kepadatan'),
  tabel(335, /^laju pertumbuhan penduduk menurut kecamatan/i, 'kec_laju'),
  tabel(337, /^rasio jenis kelamin penduduk menurut kecamatan/i, 'kec_rasio_jk'),
  tabel(104, /^luas daerah menurut kecamatan/i, 'kec_luas'),
  tabel(105, /^jumlah kelurahan menurut kecamatan/i, 'kec_kelurahan'),
  {
    domain: DEPOK, varId: 76, judul: /^jumlah kepala keluarga menurut kecamatan dan jenis kelamin/i,
    aturan: [
      { indikator: 'kec_kk', baris: 'kecamatan', kolomPola: SEMUA },
      { indikator: 'kec_kk_pr', baris: 'kecamatan', kolomPola: /^perempuan$/i },
    ],
  },
  tabel(170, /^jumlah peserta keluarga berencana \(kb\) aktif menurut kecamatan/i, 'kec_kb'),

  ...sekolah('TK', /\(TK\)/, [[120], 121, 122]),
  ...sekolah('SD', /\(SD\)/, [[125], 126, 127]),
  ...sekolah('SMP', /\(SMP\)/, [[129, 137], 138, 139]),
  ...sekolah('SMA', /\(SMA\)/, [[143], 144, 145]),
  ...sekolah('SMK', /\(SMK\)/, [[146], 147, 148]),

  tabel(165, /^jumlah tenaga kesehatan menurut kecamatan/i, 'kec_nakes', { kolomPola: /./, dimensi: { profesi: /^(dokter|perawat|bidan|farmasi|kesehatan|tenaga|ahli)/i } }),
  tabel(167, /^jumlah puskesmas menurut kecamatan/i, 'kec_puskesmas', { kolomPola: /non rawat inap$/i }),
  tabel(168, /^jumlah klinik pratama menurut kecamatan/i, 'kec_klinik'),
  tabel(169, /^jumlah posyandu menurut kecamatan/i, 'kec_posyandu'),
  tabel(77, /^jumlah rumah sakit umum menurut kecamatan/i, 'kec_rs_umum'),
  tabel(166, /^jumlah rumah sakit khusus menurut kecamatan/i, 'kec_rs_khusus'),

  tabel(71, /^jumlah koperasi aktif menurut kecamatan/i, 'kec_koperasi'),
  tabel(56, /^jumlah pencari kerja menurut kecamatan/i, 'kec_pencari_kerja'),
];
