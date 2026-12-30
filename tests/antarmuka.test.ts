import { describe, expect, it } from 'vitest';
import { bacaIndikator, bacaJson, CACHE_KOSONG } from '../pipeline/berkas.ts';
import { bukaKutipan, gabung, type BerkasKutipan } from '../pipeline/gabung.ts';
import { keCsv } from '../src/lib/csv.ts';
import { pendek, skala, teksNilai } from '../src/lib/format.ts';
import { DEPOK, Gudang } from '../src/lib/gudang.ts';
import { insightBanding, insightTren, perubahan } from '../src/lib/insight.ts';
import type { Observasi } from '../src/types/data.ts';

const g = new Gudang(
  gabung(bacaIndikator(), bukaKutipan(bacaJson<BerkasKutipan>('data/kutipan-bps.json')), CACHE_KOSONG, '2026-12-30T00:00:00Z'),
);
const obs = (i: string, y: number, v: number, x: Partial<Observasi> = {}): Observasi => ({ i, r: DEPOK, y, v, s: 'x', ...x });

describe('format', () => {
  it('memakai penulisan angka Indonesia', () => {
    expect(teksNilai(g.indikator('penduduk'), 2167961)).toBe('2.167.961 jiwa');
    expect(teksNilai(g.indikator('miskin_persen'), 2.3)).toBe('2,30%');
    expect(teksNilai(g.indikator('pdrb_adhb'), 101213.64)).toBe('Rp101,2 triliun');
    expect(teksNilai(g.indikator('miskin_jumlah'), 63.45)).toBe('63.450 jiwa');
  });
  it('nilai kecil tidak dibulatkan menjadi nol', () => {
    expect(pendek(g.indikator('pdrb_sektor'), 47)).toBe('Rp0,05\u00a0T');
  });
  it.each([[[2.34, 2.31, 2.01]], [[82.53, 84.04]], [[2113620, 2167961]], [[7.5, 2]], [[5, 5]]])('sumbu memuat semua nilai dengan langkah rata: %j', (nilai) => {
    const s = skala(g.indikator('miskin_persen'), nilai);
    expect(s.domain[0]).toBeLessThanOrEqual(Math.min(...nilai));
    expect(s.domain[1]).toBeGreaterThanOrEqual(Math.max(...nilai));
    const langkah = s.garis.slice(1).map((v, k) => v - s.garis[k]!);
    for (const l of langkah) expect(l).toBeCloseTo(langkah[0]!, 6);
    expect(s.garis.length).toBeLessThanOrEqual(9);
  });
});

describe('insight', () => {
  it('turunnya kemiskinan membaik, turunnya IPM memburuk', () => {
    expect(perubahan(g.indikator('miskin_persen'), 2.31, 2.01)).toMatchObject({ arah: 'turun', teks: 'turun 0,30 poin', makna: 'baik' });
    expect(perubahan(g.indikator('ipm'), 84, 83).makna).toBe('buruk');
  });
  it('perubahan sangat kecil tidak dinilai', () => {
    expect(perubahan(g.indikator('lpe'), 5.47, 5.5)).toMatchObject({ makna: 'netral', kecil: true });
    expect(insightTren(g.indikator('lpe'), [obs('lpe', 2024, 5.47), obs('lpe', 2025, 5.5)])).toContain('hampir tidak berubah');
  });
  it('tidak menghitung perubahan melewati pergantian dasar perhitungan', () => {
    const baru = g.pada('penduduk', 2025)!;
    expect(baru.putus).toBe(true);
    expect(g.sebelum(baru)).toBeUndefined();
    expect(g.sebanding('penduduk').map((o) => o.y)).toEqual([2023, 2024]);
    const teks = insightTren(g.indikator('penduduk'), g.seri('penduduk'));
    expect(teks).toContain('naik 0,85%');
    expect(teks).toContain('tidak dibandingkan langsung');
  });
  it('menangani potongan deret yang lebih baru', () => {
    const teks = insightTren(g.indikator('tpt'), [obs('tpt', 2021, 9), obs('tpt', 2022, 8, { putus: true }), obs('tpt', 2023, 7)]);
    expect(teks).toContain('dari 8,00% pada 2022 menjadi 7,00% pada 2023');
  });
  it('tidak menyebut naik turun bila deret tidak pernah berbalik', () => {
    const teks = insightTren(g.indikator('rs_umum'), [obs('rs_umum', 2022, 22), obs('rs_umum', 2023, 23), obs('rs_umum', 2024, 23), obs('rs_umum', 2025, 24)]);
    expect(teks).toContain('cenderung naik');
    expect(teks).not.toContain('naik turun');
  });
  it('nilai sama mendapat peringkat sama', () => {
    const d = [obs('uhh', 2025, 76.61, { r: '3275' }), obs('uhh', 2025, 76.3, { r: '3273' }), obs('uhh', 2025, 76.3), obs('uhh', 2025, 76.25, { r: '3271' })];
    expect(insightBanding(g, g.indikator('uhh'), d, DEPOK)).toContain('tertinggi ke-2 (bersama kota lain');
  });
});

describe('CSV', () => {
  const d = g.semua('penduduk');
  const baris = keCsv(g, d).split('\r\n');
  it('memuat setiap baris beserta satuan, tahun, dan tautan sumber', () => {
    expect(baris).toHaveLength(d.length + 1);
    for (const b of baris.slice(1)) expect(b).toMatch(/,20\d\d,.*"jiwa".*https:\/\//);
  });
  it('angka ditulis mentah agar bisa dihitung', () => expect(keCsv(g, d)).toContain(',2167961,'));
});

it('setiap indikator tanpa data punya tautan tabel resmi', () => {
  for (const i of g.data.indikator) if (!g.semua(i.id).length) expect(i.tabel, i.id).toMatch(/^https:\/\/.*bps\.go\.id/);
});
