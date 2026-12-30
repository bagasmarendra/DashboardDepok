/** Kalimat kesimpulan. Semua angka dan arah berasal dari observasi; tidak ada narasi yang ditulis tangan. */
import type { Indikator, Observasi } from '../types/data.ts';
import { angka, teksNilai } from './format.ts';
import { Gudang, JABAR } from './gudang.ts';

export interface Perubahan {
  arah: 'naik' | 'turun' | 'tetap';
  teks: string;
  /** Perubahan terlalu kecil untuk dinilai. */
  kecil?: boolean;
  /** Menurut sifat indikator: membaik, memburuk, atau tidak dinilai. */
  makna: 'baik' | 'buruk' | 'netral';
}

/** Persentase dan indeks dibandingkan dengan selisih poin; ukuran lain dengan persen. */
export function perubahan(i: Indikator, awal: number, akhir: number): Perubahan {
  const beda = Number((akhir - awal).toFixed(4));
  const poin = i.satuan === '%' || i.satuan === 'indeks' || i.satuan === 'tahun';
  const nol = poin ? Math.abs(beda) < 0.005 : Math.abs(beda / awal) < 0.0005;
  if (nol) return { arah: 'tetap', teks: 'tidak berubah', makna: 'netral' };
  const arah = beda > 0 ? 'naik' : 'turun';
  const besar = poin
    ? `${angka(Math.abs(beda), 2)} ${i.satuan === 'tahun' ? 'tahun' : 'poin'}`
    : `${angka(Math.abs(beda / awal) * 100, 2)}%`;
  // Selisih persentase yang sangat kecil tetap ditulis, tetapi tidak dinilai membaik atau memburuk.
  const kecil = i.satuan === '%' && Math.abs(beda / awal) < 0.01;
  return { arah, teks: `${arah} ${besar}`, kecil, makna: kecil || i.arah === 'netral' ? 'netral' : i.arah === arah ? 'baik' : 'buruk' };
}

export function insightTren(i: Indikator, semua: Observasi[], wilayah = 'Kota Depok'): string {
  const potongan = Gudang.potong(semua);
  if (potongan.length > 1) {
    const seri = potongan.findLast((x) => x.length > 1) ?? potongan.at(-1)!; // potongan terbaru yang punya tren
    const baru = semua.at(-1)!;
    if (seri.includes(baru)) return insightTren(i, seri.map((o, k) => (k ? o : { ...o, putus: false })), wilayah);
    return `${insightTren(i, seri, wilayah)} Angka ${baru.y} (${teksNilai(i, baru.v)}) berasal dari tabel berbeda, jadi tidak dibandingkan langsung.`;
  }
  const seri = semua;
  const a = seri[0];
  const z = seri.at(-1);
  if (!a || !z) return '';
  if (seri.length === 1) return `${i.nama} ${wilayah} tercatat ${teksNilai(i, a.v)} pada ${a.y}. Baru ada data satu tahun, jadi trennya belum bisa disimpulkan.`;
  const p = perubahan(i, a.v, z.v);
  const langkah = seri.slice(1).map((o, k) => Math.sign(o.v - seri[k]!.v));
  const searah = langkah.every((l) => l === langkah[0]);
  const berlawanan = langkah.some((l) => l === -Math.sign(z.v - a.v));
  const ujung = `dari ${teksNilai(i, a.v)} pada ${a.y} menjadi ${teksNilai(i, z.v)} pada ${z.y}`;
  if (p.arah === 'tetap' || p.kecil) return `${i.nama} ${wilayah} hampir tidak berubah, ${ujung}.`;
  const pola = seri.length === 2 ? p.arah : searah ? `${p.arah} pada setiap data yang tersedia` : !berlawanan ? `cenderung ${p.arah}` : `sempat naik turun, tetapi secara keseluruhan ${p.arah}`;
  const nilai = p.makna === 'baik' ? ' Artinya kondisinya membaik.' : p.makna === 'buruk' ? ' Artinya kondisinya kurang baik dibanding awal periode.' : '';
  return `${i.nama} ${wilayah} ${pola}, ${ujung} (${p.teks}).${nilai}`;
}

/** Kalimat perbandingan antarwilayah pada tahun yang sama. */
export function insightBanding(g: Gudang, i: Indikator, daftar: Observasi[], fokus: string): string {
  const kota = daftar.filter((o) => o.r !== JABAR).sort((a, b) => b.v - a.v);
  const f = daftar.find((o) => o.r === fokus);
  const jabar = daftar.find((o) => o.r === JABAR);
  if (!f) return `Data ${g.wilayah(fokus)} belum tersedia untuk tahun ini.`;
  const kal: string[] = [];
  if (kota.length > 1) {
    // Nilai yang sama mendapat peringkat yang sama.
    const ke = kota.filter((o) => o.v > f.v).length + 1;
    const seri = kota.filter((o) => o.v === f.v).length > 1;
    const terendah = kota.every((o) => o.v >= f.v);
    const posisi = `${ke === 1 ? 'tertinggi' : terendah ? 'terendah' : `tertinggi ke-${ke}`}${seri ? ' (bersama kota lain dengan nilai sama)' : ''}`;
    kal.push(`Pada ${f.y}, ${i.nama.toLowerCase().replace(/^ipm/, 'IPM').replace('pdrb', 'PDRB')} ${g.wilayah(fokus)} (${teksNilai(i, f.v)}) ${posisi} di antara ${kota.length} kota yang dibandingkan.`);
  }
  if (jabar && i.sifat === 'rasio') {
    const s = f.v - jabar.v;
    kal.push(
      Math.abs(s) < 0.005
        ? `Nilainya sama dengan angka Jawa Barat.`
        : `Nilainya ${s > 0 ? 'di atas' : 'di bawah'} angka Jawa Barat (${teksNilai(i, jabar.v)}).`,
    );
  }
  return kal.join(' ');
}
