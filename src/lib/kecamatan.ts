/**
 * Daftar baku 11 kecamatan. Batas wilayah (BIG) dan statistik (BPS) dihubungkan lewat kode ini, bukan lewat nama.
 * kode        : kode wilayah BPS (3276 + nomor baris tabel BPS Kota Depok)
 * kemendagri  : kode wilayah administrasi pemerintahan yang dipakai BIG
 */
export const KODE_DEPOK = '3276';

export interface Kecamatan {
  kode: string;
  kemendagri: string;
  nama: string;
}

export const KECAMATAN: Kecamatan[] = [
  { kode: '3276010', kemendagri: '32.76.03', nama: 'Sawangan' },
  { kode: '3276011', kemendagri: '32.76.11', nama: 'Bojongsari' },
  { kode: '3276020', kemendagri: '32.76.01', nama: 'Pancoran Mas' },
  { kode: '3276021', kemendagri: '32.76.07', nama: 'Cipayung' },
  { kode: '3276030', kemendagri: '32.76.05', nama: 'Sukmajaya' },
  { kode: '3276031', kemendagri: '32.76.08', nama: 'Cilodong' },
  { kode: '3276040', kemendagri: '32.76.02', nama: 'Cimanggis' },
  { kode: '3276041', kemendagri: '32.76.10', nama: 'Tapos' },
  { kode: '3276050', kemendagri: '32.76.06', nama: 'Beji' },
  { kode: '3276060', kemendagri: '32.76.04', nama: 'Limo' },
  { kode: '3276061', kemendagri: '32.76.09', nama: 'Cinere' },
];

const NAMA = new Map(KECAMATAN.map((k) => [k.kode, k.nama]));
export const namaKecamatan = (kode: string) => NAMA.get(kode) ?? (kode === KODE_DEPOK ? 'Kota Depok' : kode);
