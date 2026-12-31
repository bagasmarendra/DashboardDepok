import type { Observasi } from '../types/data.ts';
import type { Gudang } from './gudang.ts';

const KOLOM = ['Indikator', 'Istilah resmi', 'Kode wilayah', 'Wilayah', 'Rincian', 'Tahun', 'Periode', 'Nilai', 'Satuan', 'Sumber', 'Tautan sumber', 'Cara pengambilan', 'Tanggal diambil', 'Catatan'];

/** Kutip sel dan cegah spreadsheet menjalankan teks sebagai rumus. */
export const sel = (v: string | number) => {
  if (typeof v === 'number') return String(v);
  const aman = /^[=+\-@\t]/.test(v) ? `'${v}` : v;
  return `"${aman.replaceAll('"', '""')}"`;
};

export function keCsv(g: Gudang, daftar: Observasi[]): string {
  const baris = daftar.map((o) => {
    const i = g.indikator(o.i);
    const s = g.sumber(o);
    return [i.nama, i.resmi, o.r, g.wilayah(o.r), Object.values(o.d ?? {}).join(' / '), o.y, o.p ?? String(o.y), o.v, i.satuan, `${s.penerbit}: ${s.judul}`, s.url, s.jenis === 'api' ? 'API BPS' : 'Kutipan tabel BPS', s.diakses.slice(0, 10), o.n ?? '']
      .map(sel)
      .join(',');
  });
  return [KOLOM.map(sel).join(','), ...baris].join('\r\n');
}

export const unduhCsv = (g: Gudang, daftar: Observasi[], nama: string) => simpanCsv(keCsv(g, daftar), nama);

export function simpanCsv(isi: string, nama: string) {
  // BOM membuat Excel membaca huruf dengan benar.
  const url = URL.createObjectURL(new Blob(['\ufeff', isi], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `depok-data-center_${nama.replaceAll(/[^\w-]+/g, '-')}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  // Beri waktu browser memulai unduhan sebelum alamatnya dicabut.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
