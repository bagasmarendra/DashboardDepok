/** CLI: ambil data dari WebAPI BPS → data/api-bps.json. Dipanggil GitHub Actions atau `npm run data:fetch`. */
import { ambilSemua } from './ambil.ts';
import { bacaCache, bacaIndikator, bacaIndikatorKecamatan, bacaIndikatorLab, bacaKatalog, tulisJson } from './berkas.ts';
import { BpsClient } from './bps-client.ts';
import { SUMBER_KECAMATAN } from './sources-kecamatan.ts';
import { SUMBER_LAB, TAHUN_AWAL_LAB } from './sources-lab.ts';
import { SUMBER_API } from './sources.ts';

const apiKey = process.env.BPS_API_KEY?.trim();
if (!apiKey) {
  console.warn('::warning::BPS_API_KEY belum diatur. Pengambilan API dilewati; dashboard memakai data terakhir yang tersimpan. Lihat docs/PANDUAN-API-BPS.md');
  process.exit(0);
}

const klien = new BpsClient({ apiKey });
const { cache, katalog } = await ambilSemua(klien, SUMBER_API, bacaIndikator(), bacaCache(), new Date().toISOString(), console.log);
tulisJson('data/api-bps.json', cache);
if (Object.keys(katalog).length) {
  // Daftar semua tabel yang tersedia, untuk memudahkan penambahan indikator baru.
  tulisJson('data/katalog-variabel.json', { ...bacaKatalog(), ...Object.fromEntries(Object.entries(katalog).map(([d, v]) => [d, v.map((x) => `${x.var_id} | ${x.title} | ${x.unit ?? ''}`)])) });
}
if (cache.status.status !== 'gagal') {
  console.log('\nTabel Depok Analytics Lab');
  const lab = await ambilSemua(klien, SUMBER_LAB, [...bacaIndikator(), ...bacaIndikatorLab()], bacaCache('data/api-lab.json'), new Date().toISOString(), console.log, TAHUN_AWAL_LAB);
  tulisJson('data/api-lab.json', lab.cache);
  console.log(`Analytics Lab: ${lab.cache.status.pesan}. ${lab.cache.observasi.length} nilai tersimpan.`);

  console.log('\nTabel per kecamatan');
  const kec = await ambilSemua(klien, SUMBER_KECAMATAN, bacaIndikatorKecamatan(), bacaCache('data/api-kecamatan.json'), new Date().toISOString(), console.log);
  tulisJson('data/api-kecamatan.json', kec.cache);
  console.log(`Kecamatan: ${kec.cache.status.pesan}. ${kec.cache.observasi.length} nilai tersimpan.`);
}
console.log(`\n${cache.status.pesan}. ${cache.observasi.length} nilai tersimpan.`);
if (cache.status.status === 'gagal') {
  console.error('::error::Tidak ada tabel yang berhasil diambil dari API BPS. Dashboard tetap memakai data terakhir. Lihat docs/PANDUAN-API-BPS.md');
  // Kode keluar 0 disengaja: kegagalan API tidak boleh menghentikan deploy; statusnya tampil di halaman Tentang Data.
}
