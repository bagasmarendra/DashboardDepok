/** Kalimat interpretasi Depok Analytics Lab. Semuanya disusun dari hasil hitungan, tidak ada angka yang ditulis tetap. */
import { angka } from './format.ts';
import { TAHUN_PATAH, type HasilUji, type Model, type Selang } from './regresi.ts';

const ALFA = 0.05;
export const pct = (v: number, d = 2) => `${angka(v, d)}%`;
export const rp = (v: number, d = 1) => `Rp${angka(v, d)} triliun`;
export const nilaiP = (p: number) => (p < 0.001 ? 'kurang dari 0,001' : angka(p, 3));
/** Selang dua angka, mis. "4,83% sampai 5,31%". */
export const antara = (s: Selang, f: (v: number) => string) => `${f(s.bawah)} sampai ${f(s.atas)}`;
export const pakaiPatahan = (m: Model) => m.patahan === 'dipakai';

/** Laju yang berlaku di ujung rentang, yaitu yang diteruskan ke prediksi. */
export const lajuAkhir = (m: Model) => m.laju.sejak ?? m.laju.utama;
const gerak = (v: number) => (v >= 0 ? 'tumbuh' : 'menyusut');
const besar = (v: number, d = 2) => pct(Math.abs(v), d);
const lajuBerbeda = (m: Model) => m.koef[3]!.p < ALFA;

export function kesimpulan(m: Model): string {
  if (!pakaiPatahan(m)) return `Pada ${m.awal}–${m.akhir}, ekonomi Depok ${gerak(m.laju.utama.nilai)} rata-rata ${besar(m.laju.utama.nilai)} per tahun.`;
  const [lama, baru] = [m.laju.utama.nilai, m.laju.sejak!.nilai];
  const banding = !lajuBerbeda(m) ? 'belum terbukti berbeda dari' : baru < lama ? 'lebih lambat dari' : 'lebih cepat dari';
  return `Sejak ${TAHUN_PATAH} ekonomi Depok ${gerak(baru)} ${besar(baru)} per tahun, ${banding} ${pct(lama)} sebelumnya.`;
}

/** Peringatan bila bentuk model tidak cocok dengan rentang yang dipilih. */
export function peringatan(m: Model): string | null {
  if (m.patahan !== 'titik-kurang') return null;
  return `Rentang ini melewati ${TAHUN_PATAH}, tetapi salah satu sisinya kurang dari tiga tahun. Patahan tidak bisa dihitung, jadi model memakai satu garis dan hasilnya kurang bisa diandalkan.`;
}

export function arti(m: Model, target: number, p: Selang): string[] {
  const hasil: string[] = [];
  if (pakaiPatahan(m)) {
    const [lama, baru] = [m.laju.utama.nilai, m.laju.sejak!.nilai];
    hasil.push(`Ekonomi Depok bergerak dalam dua fase. Pada ${m.awal}–${TAHUN_PATAH - 1}, PDRB riil ${gerak(lama)} rata-rata ${besar(lama)} per tahun. Pada ${TAHUN_PATAH}–${m.akhir}, lajunya ${pct(baru)} per tahun. ${lajuBerbeda(m) ? `Selisih ${angka(Math.abs(baru - lama), 2)} poin ini terlalu besar untuk dianggap naik-turun biasa.` : 'Dengan data yang ada, kedua laju itu belum terbukti berbeda.'}`);
    const g = m.geser!.nilai;
    hasil.push(`Pada ${TAHUN_PATAH}, posisi ekonomi ${besar(g, 1)} ${g < 0 ? 'lebih rendah' : 'lebih tinggi'} daripada jika tren lama berlanjut. Waktunya bertepatan dengan pandemi, tetapi regresi ini hanya mencatat kapan polanya berubah, bukan membuktikan penyebabnya.`);
  } else {
    const l = m.laju.utama;
    const terbukti = m.koef[1]!.p < ALFA;
    hasil.push(`Ada hubungan ${l.nilai >= 0 ? 'positif' : 'negatif'} antara waktu dan ukuran ekonomi: pada ${m.awal}–${m.akhir}, PDRB riil ${gerak(l.nilai)} rata-rata ${besar(l.nilai)} per tahun. ${terbukti ? 'Arah tren ini didukung kuat oleh data.' : 'Datanya belum cukup kuat untuk memastikan arah tren ini.'}`);
  }
  hasil.push(`Jika pola ${pakaiPatahan(m) ? `sejak ${TAHUN_PATAH}` : 'itu'} berlanjut, PDRB riil ${target} diperkirakan ${rp(p.nilai)}, dengan rentang ${antara(p, (v) => rp(v))}.`);
  return hasil;
}

const simbol = (v: number, d: number) => `${v < 0 ? '−' : ''}${angka(Math.abs(v), d)}`;

export function koefisien(m: Model): { lambang: string; nilai: string; selang: string; p: string; arti: string }[] {
  return m.koef.map((k) => {
    const isi = { a: ['a', `Titik awal garis: PDRB riil ${m.awal} menurut model sekitar ${rp(Math.exp(k.nilai))}.`],
      b: ['b × t', `Setiap tahun${pakaiPatahan(m) ? ` sebelum ${TAHUN_PATAH}` : ''}, ekonomi ${gerak(m.laju.utama.nilai)} ${besar(m.laju.utama.nilai)}.`],
      c: ['c × D', `Lompatan pada ${TAHUN_PATAH}: ${besar(m.geser?.nilai ?? 0, 1)} ${(m.geser?.nilai ?? 0) < 0 ? 'di bawah' : 'di atas'} kelanjutan tren lama.`],
      d: [`d × D (tahun − ${TAHUN_PATAH})`, `Perubahan laju sejak ${TAHUN_PATAH}. Digabung dengan b, lajunya menjadi ${pct(m.laju.sejak?.nilai ?? 0)} per tahun.`] }[k.id];
    return { lambang: isi[0]!, nilai: simbol(k.nilai, 4), selang: `${simbol(k.bawah, 4)} sampai ${simbol(k.atas, 4)}`, p: k.p < 0.001 ? '< 0,001' : angka(k.p, 3), arti: isi[1]! };
  });
}

/** Pembulatan tidak boleh membuat R² terbaca sempurna. */
export const teksR2 = (r2: number) => angka(Number(r2.toFixed(4)) >= 1 ? 0.9999 : r2, 4);

export function kecocokan(m: Model, satuGaris: number | null): string[] {
  const jauh = m.sisa.reduce((a, b) => (Math.abs(b.persen) > Math.abs(a.persen) ? b : a));
  const mutu = m.mape < 1 ? 'sangat dekat dengan' : m.mape < 3 ? 'cukup dekat dengan' : 'sering jauh dari';
  return [
    `Garis model ${mutu} angka BPS: rata-rata selisihnya ${pct(m.mape)}, dan yang terbesar ${pct(Math.abs(jauh.persen))} pada ${jauh.y}. R² ${teksR2(m.r2)} berarti model menjelaskan ${pct(Math.min(99.99, m.r2 * 100))} naik-turunnya data (dalam skala logaritma).${satuGaris !== null ? ` Tanpa patahan ${TAHUN_PATAH}, rata-rata selisihnya ${pct(satuGaris)}.` : ''}`,
    'R² yang tinggi wajar untuk data yang terus naik, dan tidak menjamin ramalannya tepat. Karena itu model juga diuji dengan tahun yang disembunyikan.',
  ];
}

export function ringkasUji(u: HasilUji[]): string {
  const semuaRendah = u.every((x) => x.persen < 0);
  const semuaTinggi = u.every((x) => x.persen > 0);
  const maks = Math.max(...u.map((x) => Math.abs(x.persen)));
  const arah = u.length > 1 && (semuaRendah || semuaTinggi) ? `Ramalannya selalu terlalu ${semuaRendah ? 'rendah' : 'tinggi'}, jadi prediksi ke depan mungkin juga ${semuaRendah ? 'terlalu rendah' : 'terlalu tinggi'}.` : 'Arah melesetnya tidak selalu sama.';
  return `Selisih terbesar ${pct(maks, 1)}. ${u.length > 1 ? arah : ''}`.trim();
}

export interface Periksa { nama: string; lolos: boolean; isi: string }

export function asumsi(m: Model, patahData: number | null): Periksa[] {
  const { dw, normal, ragam, patahan } = m.uji;
  const hasil: Periksa[] = [
    { nama: 'Selisih antartahun tidak berkaitan', lolos: dw >= 1.5 && dw <= 2.5, isi: dw >= 1.5 && dw <= 2.5 ? `Durbin–Watson ${angka(dw, 2)}, dekat dengan 2 seperti yang diharapkan.` : `Durbin–Watson ${angka(dw, 2)}, jauh dari 2. Selisih satu tahun cenderung ${dw < 2 ? 'terbawa ke' : 'berbalik di'} tahun berikutnya, sehingga rentang prediksi bisa terlalu sempit.` },
    { nama: 'Besar selisih merata', lolos: ragam >= ALFA, isi: ragam >= ALFA ? `Breusch–Pagan p = ${nilaiP(ragam)}. Tidak ada tanda selisih membesar di masa tertentu.` : `Breusch–Pagan p = ${nilaiP(ragam)}. Selisih lebih besar di sebagian masa, jadi rentang prediksi perlu dibaca longgar.` },
    { nama: 'Selisih menyebar normal', lolos: normal >= ALFA, isi: `Shapiro–Wilk p = ${nilaiP(normal)}. ${normal >= ALFA ? 'Tidak ada tanda penyimpangan dari sebaran normal.' : 'Sebarannya menyimpang dari normal, jadi rentang prediksi kurang tepat.'}` },
  ];
  if (patahan !== undefined) hasil.push({ nama: `Patahan ${TAHUN_PATAH} memang diperlukan`, lolos: patahan < ALFA && patahData === TAHUN_PATAH, isi: `Uji Chow p ${patahan < 0.001 ? '< 0,001' : `= ${angka(patahan, 3)}`}. ${patahData === TAHUN_PATAH ? `Dari semua tahun yang mungkin, ${TAHUN_PATAH} juga paling cocok dengan data.` : `Menurut data saja, patahan paling cocok di ${patahData}. ${TAHUN_PATAH} tetap dipakai karena dipilih dari peristiwanya.`}` });
  return hasil;
}

export function keterbatasan(m: Model, target: number, tahunTerbaru: number): string[] {
  const nSejak = m.titik.filter((t) => t.y >= TAHUN_PATAH).length;
  const jarak = target - m.akhir;
  const hasil = [
    `Model hanya memakai ${m.titik.length} titik tahunan${pakaiPatahan(m) ? `, dan laju sejak ${TAHUN_PATAH} bertumpu pada ${nSejak} titik` : ''}. Satu angka yang direvisi BPS bisa menggeser hasilnya.`,
    'Rentang 95% menganggap pola terakhir berlanjut. Guncangan baru seperti pandemi, perubahan kebijakan, atau krisis tidak termasuk di dalamnya.',
    'Tahun bukan penyebab pertumbuhan. Model menggambarkan pola waktu dan tidak menjelaskan mengapa ekonomi tumbuh.',
  ];
  if (jarak >= 3) hasil.push(`Prediksi ${target} berjarak ${jarak} tahun dari data terakhir yang dipakai. Makin jauh jaraknya, makin besar kemungkinan melesetnya.`);
  if (m.akhir >= tahunTerbaru - 1) hasil.push(`Menurut catatan tabel BPS, angka ${tahunTerbaru - 1} masih sementara dan ${tahunTerbaru} sangat sementara, sehingga dapat berubah.`);
  return hasil;
}

export interface UjiTriwulan { tahun: number; sampai: string; n: number; laju: number; perkiraan: number; lajuModel: number; posisi: 'dalam' | 'atas' | 'bawah' }

/** Bandingkan prediksi tahun berjalan dengan triwulan yang sudah terbit; perbandingannya selalu triwulan yang sama. */
export function ujiTriwulan(m: Model, triwulan: { y: number; t: string; v: number }[]): UjiTriwulan | null {
  const tahun = m.akhir + 1;
  const kini = triwulan.filter((x) => x.y === tahun);
  const lalu = kini.map((x) => triwulan.find((z) => z.y === m.akhir && z.t === x.t));
  if (!kini.length || lalu.some((x) => !x)) return null;
  const kali = kini.reduce((n, x) => n + x.v, 0) / lalu.reduce((n, x) => n + x!.v, 0);
  const p = m.prediksi(tahun);
  const dasar = m.titik.at(-1)!.v;
  const perkiraan = dasar * kali;
  return {
    tahun, n: kini.length, sampai: kini.map((x) => x.t).sort().at(-1)!, laju: (kali - 1) * 100, perkiraan,
    lajuModel: (p.nilai / dasar - 1) * 100,
    posisi: perkiraan > p.atas ? 'atas' : perkiraan < p.bawah ? 'bawah' : 'dalam',
  };
}
