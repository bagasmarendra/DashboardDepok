/** Gabungkan kutipan + cache API menjadi public/data/dataset.json, lalu validasi. */
import { mkdirSync } from 'node:fs';
import { bacaCache, bacaIndikator, bacaJson, tulisJson } from './berkas.ts';
import { bukaKutipan, gabung, periksa, type BerkasKutipan } from './gabung.ts';

const kutipan = bukaKutipan(bacaJson<BerkasKutipan>('data/kutipan-bps.json'));
const dataset = gabung(bacaIndikator(), kutipan, bacaCache(), new Date().toISOString());

const salah = periksa(dataset);
if (salah.length) {
  console.error(`Dataset ditolak, ${salah.length} masalah:\n- ${salah.join('\n- ')}`);
  process.exit(1);
}
mkdirSync(new URL('../public/data/', import.meta.url), { recursive: true });
tulisJson('public/data/dataset.json', dataset, true);
const dariApi = dataset.observasi.filter((o) => dataset.sumber[o.s]!.jenis === 'api').length;
console.log(`Dataset siap: ${dataset.observasi.length} nilai (${dariApi} dari API), ${Object.keys(dataset.sumber).length} sumber.`);
for (const s of dataset.api.selisih) console.warn(`Selisih ${s.indikator} ${s.wilayah} ${s.tahun}: API ${s.api}, kutipan ${s.kutipan}`);
