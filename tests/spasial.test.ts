/** Uji peta kecamatan. Memakai data BPS yang tersimpan di repo dan batas BIG, bukan angka buatan, kecuali disebutkan. */
import { describe, expect, it } from 'vitest';
import { ambilSemua } from '../pipeline/ambil.ts';
import { bacaCache, bacaIndikator, bacaIndikatorKecamatan, bacaJson } from '../pipeline/berkas.ts';
import type { TabelDinamis } from '../pipeline/bps-client.ts';
import { gabungKecamatan, periksaKecamatan } from '../pipeline/gabung.ts';
import { SUMBER_KECAMATAN } from '../pipeline/sources-kecamatan.ts';
import { SUMBER_API } from '../pipeline/sources.ts';
import { kodeKecamatan, transformasi } from '../pipeline/transform.ts';
import { KECAMATAN } from '../src/lib/kecamatan.ts';
import { bersambung, bulat, DataSpasial, hitungKelas, insightKecamatan, insightPeta, nomorKelas } from '../src/lib/spasial.ts';
import type { PetaBatas } from '../src/types/spasial.ts';

const peta = bacaJson<PetaBatas>('public/geo/kecamatan-depok.geojson');
const cache = bacaCache('data/api-kecamatan.json');
const data = gabungKecamatan(bacaIndikatorKecamatan(), cache, '2026-12-31T00:00:00Z');
const d = new DataSpasial(data, peta);

describe('penghubung batas dan statistik', () => {
  it('kode di peta sama dengan daftar baku, dan dataset lolos pemeriksaan', () => {
    expect(peta.features.map((f) => f.properties.kode).sort()).toEqual(KECAMATAN.map((k) => k.kode).sort());
    expect(periksaKecamatan(data, peta)).toEqual([]);
  });
  it('luas poligon BIG cocok dengan luas BPS (selisih di bawah 5%)', () => {
    for (const f of peta.features) {
      const bps = d.seri({ id: 'kec_luas' }, f.properties.kode).at(-1)!.v;
      expect(Math.abs(f.properties.luas / bps - 1), f.properties.nama).toBeLessThan(0.05);
    }
  });
  it('hubungan tetangga berlaku dua arah', () => {
    for (const { kode } of KECAMATAN) for (const t of d.tetangga(kode)) expect(d.tetangga(t)).toContain(kode);
    expect(d.tetangga('3276061')).toEqual(['3276060']); // Cinere hanya berbatasan dengan Limo
  });
  it('baris BPS diterima hanya bila nomor dan namanya menunjuk kecamatan yang sama', () => {
    expect(kodeKecamatan({ val: 50, label: 'Beji' })).toBe('3276050');
    expect(kodeKecamatan({ val: 20, label: 'Pancoran Mas ' })).toBe('3276020');
    expect(kodeKecamatan({ val: 3276, label: 'Kota Depok' })).toBe('3276');
    expect(kodeKecamatan({ val: 5, label: 'Sawangan' })).toBeUndefined();
    expect(kodeKecamatan({ val: 50, label: 'Tapos' })).toBeUndefined();
  });
});

describe('total kota yang salah ketik (nilai buatan)', () => {
  const tabel: TabelDinamis = {
    status: 'OK', var: [{ val: 165, label: 'Jumlah Tenaga Kesehatan Menurut Kecamatan di Kota Depok' }],
    vervar: [...KECAMATAN.map((k) => ({ val: Number(k.kode.slice(4)), label: k.nama })), { val: 3276, label: 'Kota Depok' }],
    turvar: [{ val: 1, label: 'Perawat' }, { val: 2, label: 'Bidan' }], tahun: [{ val: 124, label: '2024' }], turtahun: [{ val: 0, label: 'Tahun' }],
    datacontent: Object.fromEntries([...KECAMATAN.flatMap((k) => [[`${Number(k.kode.slice(4))}16511240`, 400], [`${Number(k.kode.slice(4))}16521240`, 10]]), ['327616511240', 5], ['327616521240', 110]]),
  };
  const sumber = SUMBER_API.find((s) => s.varId === 165)!;
  const nakes = bacaIndikator().find((i) => i.id === 'nakes')!;
  it('ditahan, sedangkan total yang benar tetap dipakai', () => {
    const h = transformasi(tabel, 165, sumber.aturan[0]!, nakes, '3276', 's');
    expect(h.observasi.map((o) => [o.d!.profesi, o.v])).toEqual([['Bidan', 110]]);
    expect(h.ditahan).toHaveLength(1);
    expect(h.masalah.join()).toContain('tertulis 5');
  });
  it('tidak dihidupkan lagi dari data lama', async () => {
    const klien = { variabel: async () => [], periode: async () => [], data: async () => tabel };
    const lama = { status: { status: 'berhasil' as const, masalah: [] }, sumber: { 'api-3276-165': { id: 'api-3276-165', judul: '', url: '', penerbit: '', jenis: 'api' as const, diakses: '' } }, observasi: [{ i: 'nakes', r: '3276', y: 2024, v: 5, s: 'api-3276-165', d: { profesi: 'Perawat' } }] };
    const { cache: baru } = await ambilSemua(klien, [sumber], bacaIndikator(), lama, '2026-12-31T00:00:00Z');
    expect(baru.observasi.some((o) => o.v === 5)).toBe(false);
  });
});

describe('data per kecamatan', () => {
  it('semua indikator punya aturan pengambilan atau rumus, dan semua lapisan punya data', () => {
    const diambil = new Set(SUMBER_KECAMATAN.flatMap((s) => s.aturan.map((a) => a.indikator)));
    for (const i of data.indikator) {
      expect(i.turunan ? diambil.has(i.turunan.pembilang) && diambil.has(i.turunan.penyebut) : diambil.has(i.id), i.id).toBe(true);
      for (const rinci of i.rincian?.pilihan ?? [undefined]) expect(d.tahun({ id: i.id, rinci }).length, `${i.id} ${rinci}`).toBeGreaterThan(0);
    }
  });
  it('tahun yang tidak diterbitkan BPS tidak muncul', () => {
    expect(d.tahun({ id: 'kec_penduduk' })).toEqual(expect.arrayContaining([2015, 2020, 2024]));
    for (const t of [2021, 2022, 2023]) expect(d.tahun({ id: 'kec_penduduk' })).not.toContain(t);
  });
  it('isian kosong tetap kosong', () => {
    const n = d.pada({ id: 'kec_rs_umum' }, 2024);
    expect(n).toHaveLength(9);
    expect(n.some((o) => o.v === 0)).toBe(false);
  });
  it('per 10.000 penduduk hanya memakai penduduk tahun yang sama', () => {
    const l = { id: 'kec_koperasi', per: true };
    const [k, p] = [d.satu({ id: 'kec_koperasi' }, '3276050', 2024)!, d.satu({ id: 'kec_penduduk' }, '3276050', 2024)!];
    expect(d.satu(l, '3276050', 2024)!.v).toBeCloseTo((k.v / p.v) * 10_000, 3);
    expect(d.tahun(l)).not.toContain(2022);
    expect(d.satu(l, '3276050', 2024)!.sumber).toHaveLength(2);
    expect(d.satu(l, '3276050', 2024)!.putus).toBe(true);
  });
  it('murid per guru dihitung per jenjang', () => {
    const v = (id: string) => d.satu({ id, rinci: 'SD' }, '3276041', 2024)!.v;
    expect(v('kec_murid_guru')).toBeCloseTo(v('kec_murid') / v('kec_guru'), 3);
  });
});

describe('kelas warna', () => {
  it('batas kelas bulat dan berada di rentang yang diminta', () => {
    expect(bulat(1180, 1270)).toBe(1200);
    expect(bulat(-0.11, 0.1)).toBe(0);
    expect(bulat(3, 4)).toBe(4);
  });
  it('semua nilai di semua lapisan mendapat warna, dan kelasnya terisi', () => {
    for (const i of d.pilihan()) for (const rinci of i.rincian?.pilihan ?? [undefined]) for (const per of i.perPenduduk ? [false, true] : [false]) {
      const l = { id: i.id, rinci, per };
      const v = d.semua(l).map((o) => o.v);
      const k = hitungKelas(d.tampil(l), v);
      expect(k.label).toHaveLength(k.warna.length);
      const isi = new Set(v.map((x) => nomorKelas(k, x)));
      expect(isi.size, `${i.id} ${rinci} ${per}`).toBe(k.warna.length);
    }
  });
  it('nilai negatif dipisahkan di angka nol', () => {
    const k = hitungKelas({ desimal: 2, satuan: '%' }, [-0.4, -0.1, 0.1, 0.8, 1.2, 2.3, 3.1]);
    expect(k.batas[0]).toBe(0);
    expect(nomorKelas(k, -0.1)).toBe(0);
    expect(nomorKelas(k, 0.1)).toBe(1);
  });
});

describe('insight', () => {
  it('kawasan bersambung mengikuti batas bersama', () => {
    expect(bersambung(d, ['3276061', '3276060', '3276050'])).toBe(true); // Cinere–Limo–Beji
    expect(bersambung(d, ['3276061', '3276041'])).toBe(false); // Cinere–Tapos
  });
  it('tidak membandingkan tahun yang dasar perhitungannya berbeda', () => {
    const t = insightPeta(d, { id: 'kec_penduduk' }, 2020).join(' ');
    expect(t).toContain('tidak dibandingkan dengan 2019');
    expect(t).not.toMatch(/kecamatan (naik|turun)/);
  });
  it('tidak memuat kata sebab-akibat atau nilai rusak di lapisan mana pun', () => {
    for (const i of d.pilihan()) {
      const l = d.rapikan({ id: i.id });
      for (const t of d.tahun(l)) {
        const teks = [...insightPeta(d, l, t), ...KECAMATAN.flatMap((k) => insightKecamatan(d, l, t, k.kode))].join(' ');
        expect(teks).not.toMatch(/karena (?!dasar)|akibat|disebabkan|NaN|undefined|Infinity/);
      }
    }
  });
});
