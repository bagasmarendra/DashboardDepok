import { describe, expect, it } from 'vitest';
import { gabungLab, periksa } from '../pipeline/gabung.ts';
import { SUMBER_LAB } from '../pipeline/sources-lab.ts';
import { transformasi } from '../pipeline/transform.ts';
import * as narasi from '../src/lib/narasi.ts';
import { modelkan, patahTerbaik, ujiRamalan, type Titik } from '../src/lib/regresi.ts';
import type { Dataset } from '../src/types/data.ts';
import acuan from './lab-acuan.json' with { type: 'json' };

const titik: Titik[] = Object.entries(acuan.data).map(([y, v]) => ({ y: Number(y), v: v / 1000 }));
const rentang = (a: number, z: number) => titik.filter((t) => t.y >= a && t.y <= z);
/** Kesalahan relatif paling besar satu per sejuta. */
const cocok = (kita: number, mereka: number, batas = 1e-6) => expect(Math.abs(kita - mereka) / Math.max(1e-12, Math.abs(mereka))).toBeLessThan(batas);

describe('regresi Analytics Lab sama dengan statsmodels dan SciPy', () => {
  for (const a of acuan.hasil)
    it(`rentang ${a.rentang.join('–')}`, () => {
      const m = modelkan(rentang(a.rentang[0]!, a.rentang[1]!));
      expect(m.patahan === 'dipakai').toBe(a.patah);
      m.koef.forEach((k, i) => {
        cocok(k.nilai, a.b[i]!);
        cocok(k.se, a.se[i]!);
        cocok(k.p, a.p[i]!, 1e-4);
        cocok(k.bawah, a.ci[i]![0]!, 1e-5);
        cocok(k.atas, a.ci[i]![1]!, 1e-5);
      });
      cocok(m.r2, a.r2);
      cocok(m.r2Adj, a.r2adj);
      cocok(m.uji.dw, a.dw);
      cocok(m.uji.ragam, a.bp);
      cocok(m.uji.normal, a.sw, 1e-3);
      if (a.chow) cocok(m.uji.patahan!, a.chow, 1e-4);
      [1, 5].forEach((h, i) => {
        const p = m.prediksi(m.akhir + h);
        cocok(p.nilai, a.ramal[i]![0]!);
        cocok(p.bawah, a.ramal[i]![1]!);
        cocok(p.atas, a.ramal[i]![2]!);
      });
    });
});

describe('aturan model', () => {
  it('memilih bentuk model dari jumlah titik di kedua sisi 2020', () => {
    expect(modelkan(rentang(2010, 2019)).patahan).toBe('semua-sebelum');
    expect(modelkan(rentang(2020, 2025)).patahan).toBe('semua-sejak');
    expect(modelkan(rentang(2010, 2021)).patahan).toBe('titik-kurang');
    expect(modelkan(rentang(2018, 2025)).patahan).toBe('titik-kurang');
    expect(modelkan(rentang(2017, 2022)).patahan).toBe('dipakai');
    expect(() => modelkan(rentang(2022, 2025))).toThrow();
  });
  it('data sendiri juga menunjuk 2020 sebagai titik patah', () => expect(patahTerbaik(titik)).toBe(2020));
  it('uji ramalan tidak pernah melihat tahun yang disembunyikan', () => {
    const u = ujiRamalan(modelkan(titik));
    expect(u.map((x) => x.sampai)).toEqual([2022, 2023, 2024]);
    expect(u.map((x) => Number(x.persen.toFixed(2)))).toEqual([-2.61, -1.63, -0.9]);
    // Mengubah data yang disembunyikan tidak boleh mengubah ramalannya.
    const lain = titik.map((t) => (t.y > 2022 ? { ...t, v: t.v * (t.y === 2025 ? 1 : 1.3) } : t));
    cocok(ujiRamalan(modelkan(lain))[0]!.ramal.nilai, u[0]!.ramal.nilai);
  });
});

describe('narasi mengikuti hasil hitungan', () => {
  it('menyebut arah yang benar saat laju melambat, menguat, atau menyusut', () => {
    expect(narasi.kesimpulan(modelkan(titik))).toBe('Sejak 2020 ekonomi Depok tumbuh 5,07% per tahun, lebih lambat dari 7,05% sebelumnya.');
    const buat = (lama: number, baru: number) => Array.from({ length: 16 }, (_, k): Titik => ({ y: 2010 + k, v: 30 * (k < 10 ? lama ** k : lama ** 10 * baru ** (k - 10)) * (1 + (k % 3) * 0.001) }));
    expect(narasi.kesimpulan(modelkan(buat(1.03, 1.08)))).toContain('lebih cepat dari');
    expect(narasi.kesimpulan(modelkan(buat(1.03, 0.97)))).toContain('menyusut');
    expect(narasi.kesimpulan(modelkan(buat(1.05, 1.05)))).toContain('belum terbukti berbeda');
    const turun = modelkan(buat(0.96, 1).slice(0, 10));
    expect(narasi.arti(turun, 2024, turun.prediksi(2024))[0]).toContain('hubungan negatif');
  });
  it('memperingatkan bila patahan tidak bisa dihitung', () => {
    expect(narasi.peringatan(modelkan(rentang(2010, 2021)))).toContain('kurang dari tiga tahun');
    expect(narasi.peringatan(modelkan(titik))).toBeNull();
  });
  it('R² tidak pernah dibulatkan menjadi sempurna', () => expect(narasi.teksR2(0.99999)).toBe('0,9999'));
  it('triwulan dibandingkan dengan triwulan yang sama tahun lalu', () => {
    const t = [[2025, 'I', 14.88018], [2025, 'II', 15.39048], [2025, 'III', 15.44789], [2025, 'IV', 15.72595], [2026, 'I', 15.76752], [2026, 'II', 16.26633], [2026, 'III', 16.38041]].map(([y, q, v]) => ({ y: y as number, t: q as string, v: v as number }));
    const u = narasi.ujiTriwulan(modelkan(titik), t)!;
    expect(u.laju).toBeCloseTo(5.896, 3);
    expect(u.sampai).toBe('III');
    expect(u.posisi).toBe('dalam');
    expect(narasi.ujiTriwulan(modelkan(titik), t.slice(0, 4))).toBeNull();
  });
});

describe('data Analytics Lab', () => {
  const ind = { id: 'pdrb_adhk_triwulan', wajar: [1000, 1_000_000] as [number, number], sifat: 'jumlah' as const };
  const tabel = {
    var: [{ val: 83, label: 'PDRB Triwulanan', unit: 'Miliar Rupiah' }], vervar: [{ val: 1, label: 'Pertanian' }, { val: 2, label: 'PDRB Bruto' }], turvar: [{ val: 1, label: 'Harga Berlaku' }, { val: 2, label: 'Harga Konstan 2010' }],
    tahun: [{ val: 125, label: '2025' }], turtahun: [{ val: 1, label: 'Triwulan I' }, { val: 5, label: 'Tahunan' }],
    datacontent: { '18321251': 5000, '28311251': 24364.81, '28321251': 14880.18, '28321255': 61444.52 },
  } as unknown as Parameters<typeof transformasi>[0];
  const aturan = SUMBER_LAB.find((s) => s.varId === 83)!.aturan[0]!;
  it('hanya mengambil total harga konstan per triwulan', () =>
    expect(transformasi(tabel, 83, aturan, ind, '3276', 's').observasi).toEqual([{ i: 'pdrb_adhk_triwulan', r: '3276', y: 2025, v: 14880.18, s: 's', d: { triwulan: 'I' } }]));
  it('aturan lain tetap membuang sel triwulanan', () =>
    expect(transformasi(tabel, 83, { ...aturan, triwulan: false }, ind, '3276', 's').observasi.map((o) => o.v)).toEqual([61444.52]));
  it('angka dashboard diutamakan sehingga dua halaman tidak pernah berbeda', () => {
    const sumber = (id: string) => ({ id, judul: id, url: 'https://bps.go.id', penerbit: 'BPS', jenis: 'api' as const, diakses: '2026-12-31' });
    const pdrb = { id: 'pdrb_adhk', wajar: [1000, 5_000_000] };
    const d = { versi: 1, dibuat: '2026-12-31T00:00:00Z', wilayah: { '3276': 'Kota Depok' }, api: { status: 'berhasil', masalah: [], selisih: [] }, indikator: [pdrb], sumber: { a: sumber('a') }, observasi: [{ i: 'pdrb_adhk', r: '3276', y: 2015, v: 37529.48, s: 'a' }, { i: 'tpt', r: '3276', y: 2015, v: 7, s: 'a' }] } as unknown as Dataset;
    const h = gabungLab(d, [], { status: { status: 'berhasil', masalah: [] }, sumber: { b: sumber('b') }, observasi: [{ i: 'pdrb_adhk', r: '3276', y: 2014, v: 35192.76, s: 'b' }, { i: 'pdrb_adhk', r: '3276', y: 2015, v: 99999, s: 'b' }] });
    expect(h.observasi.map((o) => [o.y, o.v])).toEqual([[2014, 35192.76], [2015, 37529.48]]);
    expect(periksa(h)).toEqual([]);
  });
});
