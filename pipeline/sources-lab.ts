/**
 * Tabel tambahan untuk Depok Analytics Lab: PDRB riil sebelum 2015 dan PDRB riil triwulanan.
 * Tahun 2014 kosong di tabel provinsi (var 101), tetapi terisi di tabel BPS Kota Depok (var 48).
 */
import type { AturanAmbil, SumberApi } from './sources.ts';

/** PDRB seri 2010 paling awal tersedia untuk tahun 2010. */
export const TAHUN_AWAL_LAB = 2010;

const KE_MILIAR = [
  { pola: /juta/i, kali: 0.001 },
  { pola: /tri?liun/i, kali: 1000 },
];
const triwulanan = (barisPola: RegExp, kolomPola: RegExp): AturanAmbil => ({ indikator: 'pdrb_adhk_triwulan', baris: 'kota', barisPola, kolomPola, triwulan: true, skala: KE_MILIAR });

export const SUMBER_LAB: SumberApi[] = [
  { domain: '3200', varId: 101, judul: /pdrb atas dasar harga konstan/i, aturan: [{ indikator: 'pdrb_adhk', baris: 'kabkota', barisPola: /depok/i, skala: KE_MILIAR }] },
  { domain: '3276', varId: 48, judul: /pdrb seri 2010 menurut pengeluaran/i, aturan: [{ indikator: 'pdrb_adhk', baris: 'kota', barisPola: /^produk domestik (regional )?bruto$/i, kolomPola: /harga konstan/i, skala: KE_MILIAR }] },
  // 2022–2025, lalu 2026 dan seterusnya di tabel baru.
  { domain: '3276', varId: 83, judul: /^pdrb triwulanan menurut lapangan usaha/i, aturan: [triwulanan(/^(pdrb|produk domestik regional) bruto$/i, /harga konstan/i)] },
  { domain: '3276', varId: 726, judul: /triwulanan atas dasar harga konstan.*17 kategori/i, aturan: [triwulanan(/^(kota depok|produk domestik regional bruto.*)$/i, /^tidak ada$/i)] },
];
