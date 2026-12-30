/**
 * Bentuk jawaban di sini mengikuti struktur tabel dinamis BPS (vervar/turvar/tahun/turtahun/datacontent).
 * Nilainya BUATAN untuk pengujian parser dan tidak pernah masuk ke dashboard.
 */
import { describe, expect, it } from 'vitest';
import { ambilSemua, pilihVariabel } from '../pipeline/ambil.ts';
import { bacaIndikator, bacaJson, CACHE_KOSONG } from '../pipeline/berkas.ts';
import { BpsClient, BpsError, type TabelDinamis } from '../pipeline/bps-client.ts';
import { bukaKutipan, gabung, periksa, tandaiPutus, type BerkasKutipan } from '../pipeline/gabung.ts';
import { SUMBER_API } from '../pipeline/sources.ts';
import { kodeWilayah, transformasi } from '../pipeline/transform.ts';

const indikator = bacaIndikator();
const ind = (id: string) => indikator.find((i) => i.id === id)!;
const kutipan = bukaKutipan(bacaJson<BerkasKutipan>('data/kutipan-bps.json'));
const jumlah = (f: (o: (typeof kutipan.observasi)[number]) => boolean) => kutipan.observasi.filter(f).reduce((n, o) => n + o.v, 0);

function tabel(p: Partial<TabelDinamis> & { varId: number; unit?: string }): TabelDinamis {
  return {
    status: 'OK', 'data-availability': 'available',
    var: [{ val: p.varId, label: 'uji', unit: p.unit ?? '' }],
    vervar: [], turvar: [{ val: 0, label: 'Tidak ada' }], tahun: [{ val: 125, label: '2025' }], turtahun: [{ val: 0, label: 'Tahun' }],
    datacontent: {}, ...p,
  };
}

describe('kutipan tabel BPS konsisten dengan total resminya', () => {
  it('kelompok umur 2023 = 2.145,40 ribu jiwa', () => {
    expect(Math.abs(jumlah((o) => o.i === 'penduduk_umur') - 2_145_400)).toBeLessThan(100);
  });
  it('11 kecamatan 2018 = 2.330.333 jiwa', () => {
    expect(jumlah((o) => o.i === 'penduduk_kecamatan' && o.y === 2018)).toBe(2_330_333);
  });
  it('seluruh lapangan usaha 2023 = PDRB ADHK 55.221,82 miliar', () => {
    expect(jumlah((o) => o.i === 'pdrb_sektor')).toBeCloseTo(55_221.82, 1);
  });
  it('laki-laki + perempuan 2025 = jumlah penduduk 2025', () => {
    expect(jumlah((o) => o.i === 'penduduk_jk')).toBe(jumlah((o) => o.i === 'penduduk' && o.r === '3276' && o.y === 2025));
  });
  it('PDRB per kapita 2025 sejalan dengan PDRB 2023 dan pertumbuhan 2024–2025', () => {
    const pdrb2025 = 55_221.82 * 1.0547 * 1.055;
    expect((pdrb2025 * 1e6) / 2_167_961).toBeCloseTo(28_342, -1);
  });
  it('lolos pemeriksaan dataset', () => {
    expect(periksa(gabung(indikator, kutipan, CACHE_KOSONG, '2026-12-30T00:00:00Z'))).toEqual([]);
  });
});

describe('transformasi', () => {
  it('membaca datacontent dengan kunci vervar+var+turvar+tahun+turtahun', () => {
    const t = tabel({ varId: 73, vervar: [{ val: 27, label: 'Kota Depok' }, { val: 3, label: 'Bogor' }], datacontent: { '277301250': 6.5, '37301250': 7.7 } });
    const h = transformasi(t, 73, { indikator: 'tpt', baris: 'kabkota', bulan: 'Agustus' }, ind('tpt'), '3200', 's');
    expect(h.observasi).toEqual([{ i: 'tpt', r: '3276', y: 2025, v: 6.5, s: 's', p: 'Agustus 2025' }]);
  });
  it('tidak menganggap "Bogor" sebagai Kota Bogor', () => {
    expect(kodeWilayah('Bogor')).toBeUndefined();
    expect(kodeWilayah('Kota Bogor')).toBe('3271');
  });
  it('menolak bila lebih dari satu sel cocok', () => {
    const t = tabel({ varId: 1, vervar: [{ val: 9, label: 'Kota Depok' }], turvar: [{ val: 1, label: 'A' }, { val: 2, label: 'B' }], datacontent: { '9111250': 5, '9121250': 6 } });
    const h = transformasi(t, 1, { indikator: 'tpt', baris: 'kabkota' }, ind('tpt'), '3200', 's');
    expect(h.observasi).toEqual([]);
    expect(h.masalah[0]).toContain('lebih dari satu sel');
  });
  it('menyamakan satuan dan menolak nilai di luar rentang wajar', () => {
    const a = { indikator: 'penduduk', baris: 'kabkota' as const, skala: [{ pola: /ribu/i, kali: 1000 }] };
    const isi = { varId: 1, vervar: [{ val: 9, label: 'Kota Depok' }], datacontent: { '9101250': 2168 } };
    expect(transformasi(tabel({ ...isi, unit: 'Ribu Jiwa' }), 1, a, ind('penduduk'), '3200', 's').observasi[0]!.v).toBe(2_168_000);
    const tanpaSatuan = transformasi(tabel(isi), 1, a, ind('penduduk'), '3200', 's');
    expect(tanpaSatuan.observasi).toEqual([]);
    expect(tanpaSatuan.masalah[0]).toContain('di luar rentang wajar');
  });
  it('membetulkan satuan BPS yang salah tulis hanya bila tidak ambigu', () => {
    const a = { indikator: 'penduduk', baris: 'kabkota' as const, skala: [{ pola: /ribu/i, kali: 1000 }], satuanBisaKeliru: true };
    const t = tabel({ varId: 1, unit: 'Ribu Jiwa', vervar: [{ val: 8, label: 'Kota Bogor' }, { val: 9, label: 'Kota Depok' }], datacontent: { '8101250': 1000.5, '9101250': 2123000 } });
    expect(transformasi(t, 1, a, ind('penduduk'), '3200', 's').observasi.map((o) => o.v)).toEqual([1_000_500, 2_123_000]);
  });
  it('memutus deret ketika dasar perhitungan berubah', () => {
    const o = (y: number) => ({ i: 'penduduk', r: '3276', y, v: 1, s: 's' });
    expect(tandaiPutus([o(2018), o(2019), o(2022), o(2024), o(2025)], indikator).map((x) => !!x.putus)).toEqual([false, false, true, true, false]);
  });
  it('memisahkan umur dan jenis kelamin', () => {
    const t = tabel({ varId: 34, unit: 'Jiwa', vervar: [{ val: 1, label: '0-4' }, { val: 17, label: 'Jumlah' }], turvar: [{ val: 5, label: 'Laki-Laki' }, { val: 7, label: 'Jumlah' }], datacontent: { '13451250': 90000, '173451250': 1000000, '13471250': 170000 } });
    const s = SUMBER_API.find((x) => x.varId === 34)!;
    expect(transformasi(t, 34, s.aturan[0]!, ind('penduduk_umur'), '3276', 's').observasi.map((o) => o.d)).toEqual([{ umur: '0–4', jk: 'Laki-laki' }]);
    expect(transformasi(t, 34, s.aturan[1]!, ind('penduduk_jk'), '3276', 's').observasi.map((o) => [o.d, o.v])).toEqual([[{ jk: 'Laki-laki' }, 1000000]]);
  });
});

describe('pemilihan variabel', () => {
  const s = { domain: '3200', varId: 73, judul: /pengangguran terbuka/i, aturan: [] };
  it('menolak ID yang judulnya berubah, lalu mencari yang benar', () => {
    const daftar = [{ var_id: 73, title: 'Produksi Padi' }, { var_id: 99, title: 'Tingkat Pengangguran Terbuka' }];
    expect(pilihVariabel(daftar, s).var_id).toBe(99);
  });
  it('gagal bila judul tidak unik', () => {
    expect(() => pilihVariabel([{ var_id: 1, title: 'Pengangguran Terbuka A' }, { var_id: 2, title: 'Pengangguran Terbuka B' }], s)).toThrow(/varId secara manual/);
  });
});

describe('klien dan pengambilan', () => {
  const balas = (status: number, isi: string) => (async () => new Response(isi, { status })) as unknown as typeof fetch;
  const klien = (f: typeof fetch) => new BpsClient({ apiKey: 'RAHASIA', fetchImpl: f, jedaMs: 0, jedaBatasMs: 0, percobaan: 1 });

  it('mengenali halaman blokir dan tidak membocorkan kunci', async () => {
    const e = await klien(balas(403, '<html>Just a moment</html>')).variabel('3276').catch((x) => x);
    expect(e).toBeInstanceOf(BpsError);
    expect(e.jenis).toBe('ditolak');
    const k = await klien(balas(200, JSON.stringify({ status: 'Error', message: 'Invalid key RAHASIA' }))).variabel('3276').catch((x) => x);
    expect(k.jenis).toBe('kunci');
    expect(k.message).not.toContain('RAHASIA');
  });

  it('mengenali jawaban kunci salah yang asli dari BPS', async () => {
    const e = await klien(balas(401, '{"status":"Error","code":"KEY_MISSING","message":"Invalid API KEY"}')).variabel('3276').catch((x) => x);
    expect(e.jenis).toBe('kunci');
  });

  it('menyusun alamat sesuai dokumentasi dan membaca semua halaman', async () => {
    const alamat: string[] = [];
    const f = (async (u: string) => {
      alamat.push(u);
      const page = Number(new URL(u).searchParams.get('page'));
      return new Response(JSON.stringify({ status: 'OK', 'data-availability': 'available', data: [{ page, pages: 2 }, [{ var_id: page, title: `T${page}` }]] }));
    }) as unknown as typeof fetch;
    expect((await klien(f).variabel('3276')).map((v) => v.var_id)).toEqual([1, 2]);
    expect(alamat[1]).toBe('https://webapi.bps.go.id/v1/api/list/model/var/domain/3276/key/RAHASIA?lang=ind&perpage=1000&page=2');
  });

  it('menolak daftar bila server mengabaikan nomor halaman', async () => {
    const f = balas(200, JSON.stringify({ status: 'OK', data: [{ page: 1, pages: 3 }, [{ var_id: 1, title: 'T' }]] }));
    expect((await klien(f).variabel('3276').catch((x) => x)).jenis).toBe('format');
  });

  it('hasil kosong (berstatus Error di BPS) bukan kegagalan', async () => {
    const f = balas(404, '{"status":"Error","data-availability":"not-available","data":[{"page":1,"pages":0},[]]}');
    expect(await klien(f).periode('3276', 1)).toEqual([]);
    expect((await klien(f).data('3276', 1, 125).catch((x) => x)).jenis).toBe('kosong');
  });

  it('menunggu lalu mencoba lagi saat batas permintaan (429) tercapai', async () => {
    let ke = 0;
    const f = (async () => (++ke === 1 ? new Response('Request rate limit exceeded.', { status: 429 }) : new Response(JSON.stringify({ status: 'OK', data: [{ page: 1, pages: 1 }, [{ var_id: 1, title: 'T' }]] })))) as unknown as typeof fetch;
    const k = new BpsClient({ apiKey: 'RAHASIA', fetchImpl: f, jedaMs: 0, jedaBatasMs: 0, percobaan: 2 });
    expect(await k.variabel('3276')).toHaveLength(1);
    expect((await klien(balas(429, 'Request rate limit exceeded.')).variabel('3276').catch((x) => x)).jenis).toBe('batas');
  });

  it('memakai baris total kota, bukan total tiap kecamatan', () => {
    const s = SUMBER_API.find((x) => x.varId === 125)!;
    const t = tabel({ varId: 125, vervar: [{ val: 1, label: 'Beji' }, { val: 12, label: 'Kota Depok' }], turvar: [{ val: 5, label: 'Negeri' }, { val: 7, label: 'Jumlah' }], datacontent: { '112571250': 40, '1212551250': 200, '1212571250': 420 } });
    expect(transformasi(t, 125, s.aturan[0]!, ind('sekolah'), '3276', 's').observasi.map((o) => [o.d, o.v])).toEqual([[{ jenjang: 'SD' }, 420]]);
  });

  it('mempertahankan data valid sebelumnya ketika API gagal', async () => {
    const lama = { status: { status: 'berhasil' as const, suksesTerakhir: '2026-01-01', masalah: [] }, sumber: { x: { id: 'x', judul: 'x', url: 'https://bps.go.id', penerbit: 'BPS', jenis: 'api' as const, diakses: '2026-01-01' } }, observasi: [{ i: 'tpt', r: '3276', y: 2025, v: 6.5, s: 'x' }] };
    const { cache } = await ambilSemua(klien(balas(503, 'down')), SUMBER_API, indikator, lama, '2026-02-01');
    expect(cache.status.status).toBe('gagal');
    expect(cache.status.suksesTerakhir).toBe('2026-01-01');
    expect(cache.observasi).toEqual(lama.observasi);
  });

  it('nilai API menggantikan kutipan dan selisihnya dicatat', () => {
    const api = { status: { status: 'berhasil' as const, masalah: [] }, sumber: { x: { id: 'x', judul: 'x', url: 'https://bps.go.id', penerbit: 'BPS', jenis: 'api' as const, diakses: '2026-01-01' } }, observasi: [{ i: 'tpt', r: '3276', y: 2025, v: 7.1, s: 'x' }] };
    const d = gabung(indikator, kutipan, api, '2026-12-30T00:00:00Z');
    expect(d.observasi.filter((o) => o.i === 'tpt' && o.r === '3276' && o.y === 2025).map((o) => o.v)).toEqual([7.1]);
    expect(d.api.selisih).toEqual([{ indikator: 'tpt', wilayah: '3276', tahun: 2025, api: 7.1, kutipan: 6.52 }]);
    expect(periksa(d)).toEqual([]);
  });

  it('semua aturan menunjuk indikator yang ada', () => {
    for (const s of SUMBER_API) for (const a of s.aturan) expect(ind(a.indikator), a.indikator).toBeDefined();
  });
});
