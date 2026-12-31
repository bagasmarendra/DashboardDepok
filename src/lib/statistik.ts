/** Sebaran peluang dan uji yang dipakai Depok Analytics Lab. Hasilnya dicocokkan dengan SciPy dan statsmodels di tests/lab.test.ts. */

function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  return -t + Math.log((2.5066282746310005 * c.reduce((n, k, j) => n + k / (x + 1 + j), 1.000000000190015)) / x);
}

/** Fungsi beta tak lengkap teregularisasi (pecahan berlanjut Lentz). */
function betaI(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - betaI(1 - x, b, a);
  const muka = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x)) / a;
  const aman = (v: number) => (Math.abs(v) < 1e-300 ? 1e-300 : v);
  let c = 1;
  let d = 1 / aman(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let m = 1; m < 300; m++) {
    for (const k of [(m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m)), (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1))]) {
      d = 1 / aman(1 + k * d);
      c = aman(1 + k / c);
      h *= d * c;
    }
    if (Math.abs(d * c - 1) < 1e-15) break;
  }
  return muka * h;
}

/** Fungsi gamma tak lengkap teregularisasi bawah (deret). Cukup untuk nilai uji yang wajar. */
function gammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x > 400) return 1;
  let suku = 1 / a;
  let jumlah = suku;
  for (let n = 1; n < 2000 && suku > jumlah * 1e-16; n++) jumlah += suku *= x / (a + n);
  return Math.min(1, jumlah * Math.exp(-x + a * Math.log(x) - lnGamma(a)));
}

const balik = (f: (x: number) => number, p: number, bawah: number, atas: number) => {
  for (let k = 0; k < 100; k++) {
    const t = (bawah + atas) / 2;
    if (f(t) < p) bawah = t;
    else atas = t;
  }
  return (bawah + atas) / 2;
};

const normal = (z: number) => 0.5 * (1 + Math.sign(z) * gammaP(0.5, (z * z) / 2));

/** Peluang dua sisi sebaran t. */
export const pT = (t: number, df: number) => betaI(df / (df + t * t), df / 2, 0.5);
/** Nilai t yang mengapit `yakin` (mis. 0,95) bagian tengah sebaran. */
export const kuantilT = (yakin: number, df: number) => balik((t) => 1 - pT(t, df), yakin, 0, 1000);
export const pF = (f: number, d1: number, d2: number) => betaI(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
export const pKhi = (x: number, df: number) => 1 - gammaP(df / 2, x / 2);

export const durbinWatson = (sisa: number[]) =>
  sisa.slice(1).reduce((n, e, k) => n + (e - sisa[k]!) ** 2, 0) / sisa.reduce((n, e) => n + e * e, 0);

/** Uji Shapiro–Wilk untuk kenormalan (Royston 1995, AS R94), 4 ≤ n ≤ 5000. Mengembalikan nilai p. */
export function shapiroWilk(data: number[]): { w: number; p: number } {
  const x = data.toSorted((a, b) => a - b);
  const n = x.length;
  const suku = (c: number[], u: number) => c.reduceRight((h, k) => h * u + k, 0);
  const m = x.map((_, k) => balik(normal, (k + 1 - 0.375) / (n + 0.25), -10, 10));
  const mm = m.reduce((h, v) => h + v * v, 0);
  const u = 1 / Math.sqrt(n);
  const ujung = [suku([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], u) - m[0]! / Math.sqrt(mm)];
  if (n > 5) ujung.push(suku([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], u) - m[1]! / Math.sqrt(mm));
  const sisaM = mm - 2 * ujung.reduce((h, _, k) => h + m[k]! ** 2, 0);
  const skala = Math.sqrt(sisaM / (1 - 2 * ujung.reduce((h, v) => h + v * v, 0)));
  const bobot = m.map((v, k) => (k < ujung.length ? -ujung[k]! : n - 1 - k < ujung.length ? ujung[n - 1 - k]! : v / skala));
  const rata = x.reduce((h, v) => h + v, 0) / n;
  const w = bobot.reduce((h, b, k) => h + b * x[k]!, 0) ** 2 / x.reduce((h, v) => h + (v - rata) ** 2, 0);
  const l = Math.log(n);
  let z: number;
  if (n < 12) {
    const g = -2.273 + 0.459 * n;
    if (Math.log(1 - w) >= g) return { w, p: 0 };
    z = (-Math.log(g - Math.log(1 - w)) - suku([0.544, -0.39978, 0.025054, -0.0006714], n)) / Math.exp(suku([1.3822, -0.77857, 0.062767, -0.0020322], n));
  } else z = (Math.log(1 - w) - suku([-1.5861, -0.31082, -0.083751, 0.0038915], l)) / Math.exp(suku([-0.4803, -0.082676, 0.0030302], l));
  return { w, p: 1 - normal(z) };
}

export interface HasilOls {
  b: number[];
  se: number[];
  /** (XᵀX)⁻¹ */
  inv: number[][];
  df: number;
  jkSisa: number;
  jkTotal: number;
  taksir: number[];
  sisa: number[];
}

/** Kuadrat terkecil biasa. Kolom X sedikit dan skalanya sepadan, jadi eliminasi Gauss–Jordan sudah cukup teliti. */
export function ols(X: number[][], y: number[]): HasilOls {
  const k = X[0]!.length;
  const a = Array.from({ length: k }, (_, i) => [
    ...Array.from({ length: k }, (_, j) => X.reduce((n, r) => n + r[i]! * r[j]!, 0)),
    ...Array.from({ length: k }, (_, j) => (i === j ? 1 : 0)),
  ]);
  for (let i = 0; i < k; i++) {
    const p = a.slice(i).reduce((m, r, j) => (Math.abs(r[i]!) > Math.abs(a[m]![i]!) ? i + j : m), i);
    [a[i], a[p]] = [a[p]!, a[i]!];
    const d = a[i]![i]!;
    if (Math.abs(d) < 1e-12) throw new Error('Data tidak cukup beragam untuk regresi ini');
    a[i] = a[i]!.map((v) => v / d);
    for (let j = 0; j < k; j++) if (j !== i) {
      const f = a[j]![i]!;
      a[j] = a[j]!.map((v, c) => v - f * a[i]![c]!);
    }
  }
  const inv = a.map((r) => r.slice(k));
  const xy = Array.from({ length: k }, (_, i) => X.reduce((n, r, j) => n + r[i]! * y[j]!, 0));
  const b = inv.map((r) => r.reduce((n, v, j) => n + v * xy[j]!, 0));
  const taksir = X.map((r) => r.reduce((n, v, j) => n + v * b[j]!, 0));
  const sisa = y.map((v, j) => v - taksir[j]!);
  const rata = y.reduce((n, v) => n + v, 0) / y.length;
  const jkSisa = sisa.reduce((n, v) => n + v * v, 0);
  const df = y.length - k;
  return { b, se: inv.map((r, i) => Math.sqrt((r[i]! * jkSisa) / df)), inv, df, jkSisa, jkTotal: y.reduce((n, v) => n + (v - rata) ** 2, 0), taksir, sisa };
}
