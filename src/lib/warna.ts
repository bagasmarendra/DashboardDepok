/** Warna mengikuti wilayah/kategori, bukan urutan, sehingga tidak berubah saat filter diganti. */
export const WARNA_WILAYAH: Record<string, string> = {
  '3276': '#1f6fd1',
  '3275': '#f47230',
  '3273': '#00b894',
  '3271': '#f2a600',
  '3674': '#ee7fac',
  '3200': '#6b7c91',
};
export const BIRU = '#1f6fd1';
export const REDUP = '#a9bfd6';
export const JK = { 'Laki-laki': '#1f6fd1', Perempuan: '#f47230' } as const;
/** Donat: 5 kategori terbesar + sisanya. */
export const DONAT = ['#1f6fd1', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#a9b7c6'];
/** Ramp satu warna untuk peta. */
export const RAMP = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac'];
export const SUMBU = { fontSize: 12, fill: '#55677d' };
export const GARIS = '#e3ebf3';
/** Kecamatan pertama dan kedua yang dipilih di peta; dipakai sama di garis batas, batang, dan garis tren. */
export const WARNA_A = '#0a2342';
export const WARNA_B = '#f47230';
/** Depok Analytics Lab, di atas latar navy-950 (lolos validasi palet mode gelap). */
export const LAB = { data: '#ffffff', model: '#4d94ea', prediksi: '#c98a0a', sumbu: '#a9c1dc', garis: '#17365f' };
