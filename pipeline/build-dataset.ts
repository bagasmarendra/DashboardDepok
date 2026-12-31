/** Gabungkan kutipan + cache API menjadi public/data/dataset.json, lalu validasi. */
import { mkdirSync } from 'node:fs';
import type { PetaBatas } from '../src/types/spasial.ts';
import { bacaCache, bacaIndikator, bacaIndikatorKecamatan, bacaIndikatorLab, bacaJson, tulisJson } from './berkas.ts';
import { bukaKutipan, gabung, gabungKecamatan, gabungLab, periksa, periksaKecamatan, type BerkasKutipan } from './gabung.ts';

const kutipan = bukaKutipan(bacaJson<BerkasKutipan>('data/kutipan-bps.json'));
const dataset = gabung(bacaIndikator(), kutipan, bacaCache(), new Date().toISOString());

const kecamatan = gabungKecamatan(bacaIndikatorKecamatan(), bacaCache('data/api-kecamatan.json'), dataset.dibuat);

const lab = gabungLab(dataset, bacaIndikatorLab(), bacaCache('data/api-lab.json'));

const salah = [...periksa(dataset), ...periksa(lab), ...periksaKecamatan(kecamatan, bacaJson<PetaBatas>('public/geo/kecamatan-depok.geojson'))];
if (salah.length) {
  console.error(`Dataset ditolak, ${salah.length} masalah:\n- ${salah.join('\n- ')}`);
  process.exit(1);
}
mkdirSync(new URL('../public/data/', import.meta.url), { recursive: true });
tulisJson('public/data/dataset.json', dataset, true);
tulisJson('public/data/kecamatan.json', kecamatan, true);
tulisJson('public/data/lab.json', lab, true);
console.log(`Data Analytics Lab siap: ${lab.observasi.length} nilai.`);
console.log(`Data kecamatan siap: ${kecamatan.observasi.length} nilai, ${Object.keys(kecamatan.sumber).length} tabel.`);
const dariApi = dataset.observasi.filter((o) => dataset.sumber[o.s]!.jenis === 'api').length;
console.log(`Dataset siap: ${dataset.observasi.length} nilai (${dariApi} dari API), ${Object.keys(dataset.sumber).length} sumber.`);
for (const s of dataset.api.selisih) console.warn(`Selisih ${s.indikator} ${s.wilayah} ${s.tahun}: API ${s.api}, kutipan ${s.kutipan}`);
