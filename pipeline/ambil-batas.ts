/**
 * CLI (dijalankan manual, `npm run geo:fetch`): ambil batas 11 kecamatan dari Badan Informasi Geospasial,
 * sederhanakan tanpa merusak garis yang dipakai bersama, lalu simpan ke public/geo/kecamatan-depok.geojson.
 * Berkas ini hanya memuat geografi. Statistik ada di berkas lain dan dihubungkan lewat kode wilayah.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KECAMATAN } from '../src/lib/kecamatan.ts';
import type { PetaBatas } from '../src/types/spasial.ts';

const LAYANAN = 'https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_KECAMATAN_AR/MapServer';
const EDISI = 'Juni 2026';
const url = `${LAYANAN}/0/query?${new URLSearchParams({ where: "wadmkk='Kota Depok'", outFields: 'kdcpum,wadmkc', outSR: '4326', returnZ: 'false', f: 'geojson' })}`;

const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
if (!res.ok) throw new Error(`Layanan BIG menjawab HTTP ${res.status}`);
const mentah = (await res.json()) as { features: { properties: Record<string, string> }[] };
for (const f of mentah.features) {
  const p = Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k.toLowerCase(), v]));
  const k = KECAMATAN.find((x) => x.kemendagri === p.kdcpum);
  if (!k || k.nama !== p.wadmkc) throw new Error(`Kode dan nama tidak cocok: ${p.kdcpum} ${p.wadmkc}`);
  f.properties = { ...k };
}
if (new Set(mentah.features.map((f) => f.properties.kode)).size !== KECAMATAN.length || mentah.features.length !== KECAMATAN.length)
  throw new Error(`BIG mengirim ${mentah.features.length} poligon, seharusnya ${KECAMATAN.length}`);

const dir = mkdtempSync(join(tmpdir(), 'batas-'));
const [masuk, keluar] = [join(dir, 'masuk.json'), join(dir, 'keluar.json')];
writeFileSync(masuk, JSON.stringify(mentah));
// mapshaper bekerja pada topologi: garis batas dua kecamatan disederhanakan sekali sehingga tidak bercelah.
execFileSync('npx', ['--yes', 'mapshaper@0.8.40', masuk, '-each', 'luas = Math.round(this.area / 1e4) / 100', '-simplify', '12%', 'keep-shapes', '-clean', '-each', 'titik = [this.innerY, this.innerX]', '-o', keluar, 'precision=0.00001', 'format=geojson'], { stdio: 'inherit' });
const peta = JSON.parse(readFileSync(keluar, 'utf8')) as PetaBatas;
rmSync(dir, { recursive: true });

/** Dua kecamatan bertetangga bila berbagi sedikitnya dua titik batas. */
const titik = new Map(peta.features.map((f) => [f.properties.kode, new Set((f.geometry.coordinates.flat(f.geometry.type === 'Polygon' ? 1 : 2) as number[][]).map(String))]));
for (const f of peta.features) {
  const milik = titik.get(f.properties.kode)!;
  f.properties.titik = f.properties.titik.map((n) => Number(n.toFixed(5))) as [number, number];
  f.properties.tetangga = [...titik].filter(([k, t]) => k !== f.properties.kode && [...t].filter((x) => milik.has(x)).length > 1).map(([k]) => k).sort();
}
peta.features.sort((a, b) => a.properties.kode.localeCompare(b.properties.kode));
peta.sumber = { penerbit: 'Badan Informasi Geospasial (BIG)', judul: 'Batas wilayah administrasi kecamatan', edisi: EDISI, url: LAYANAN, diakses: new Date().toISOString().slice(0, 10) };

mkdirSync(new URL('../public/geo/', import.meta.url), { recursive: true });
const isi = JSON.stringify(peta);
writeFileSync(new URL('../public/geo/kecamatan-depok.geojson', import.meta.url), isi);
console.log(`${peta.features.length} kecamatan, ${Math.round(isi.length / 1024)} KB, luas ${peta.features.reduce((n, f) => n + f.properties.luas, 0).toFixed(2)} km²`);
for (const f of peta.features) console.log(f.properties.kode, f.properties.nama, f.properties.luas, f.properties.titik, f.properties.tetangga.join(' '));
