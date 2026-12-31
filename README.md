# Depok Data Center

**Mengenal Depok Melalui Data.** Dashboard statistik interaktif Kota Depok untuk pembaca umum, berbasis data resmi Badan Pusat Statistik (BPS).

## Isi dashboard

| Halaman | Isi |
| --- | --- |
| Ringkasan | Delapan indikator utama, tren pilihan, dan jawaban singkat atas pertanyaan umum |
| Demografi | Penduduk, piramida umur, jenis kelamin, kecamatan |
| Ekonomi | Pertumbuhan, PDRB, lapangan usaha, inflasi |
| Sosial | Kemiskinan, IPM dan komponennya |
| Pendidikan | Partisipasi sekolah, lama sekolah, sekolah/guru/murid |
| Kesehatan | Umur harapan hidup, fasilitas, tenaga kesehatan |
| Ketenagakerjaan | Pengangguran dan partisipasi kerja |
| Perbandingan Daerah | Depok dengan Bekasi, Bogor, Bandung, Tangerang Selatan, dan Jawa Barat |
| Bandingkan Indikator | Dua sampai empat indikator sekaligus |
| Tentang Data | Status API, daftar indikator, sumber, unduh semua data |

**Peta Kecamatan (Depok Spatial Intelligence)** di `#/peta`: peta 11 kecamatan dengan pilihan 19 indikator, penggeser tahun, perbandingan dua kecamatan, dan insight yang dihitung dari data. Batas wilayah dari Badan Informasi Geospasial, statistik dari API BPS, dihubungkan lewat kode wilayah.

**Depok Analytics Lab** di `#/lab`: satu analisis statistik, yaitu regresi log-linear PDRB riil 2010–sekarang dengan patahan pada 2020, dan prediksi lima tahun ke depan. Rentang data dan tahun prediksi bisa diubah; semua hasil dan narasinya dihitung ulang di browser.

## Menjalankan di komputer

Perlu Node.js 22.18 atau lebih baru.

```bash
npm install
```

```bash
npm run dev
```

| Perintah | Kegunaan |
| --- | --- |
| `npm run build` | Menyusun dataset, memeriksa tipe, lalu build ke `dist/` |
| `npm test` | Tes pengolahan data, format angka, insight, dan CSV |
| `npm run data:fetch` | Mengambil data dari API BPS (perlu `BPS_API_KEY`) |

## Menerbitkan ke GitHub Pages

1. Buka **Settings → Pages**, pilih **Source: Deploy from a branch**, lalu branch **gh-pages** dan folder **/ (root)**. Workflow mengisi branch itu secara otomatis.
2. Pasang kunci API sebagai secret `BPS_API_KEY`. Langkahnya ada di [docs/PANDUAN-API-BPS.md](docs/PANDUAN-API-BPS.md).
3. Setiap push ke `main` akan menguji, mem-build, dan menerbitkan situs. Data diperbarui otomatis setiap Senin pagi, atau kapan saja lewat **Actions → Perbarui data dan deploy → Run workflow**.

Tanpa kunci API, situs tetap terbit dengan data kutipan tabel BPS yang ada di repository.

## Cara data mengalir

```
API BPS ──(GitHub Actions + secret)──> data/api-bps.json ─┐
                                                          ├─> validasi ─> dataset.json ─> browser
Tabel dan rilis BPS ─(dikutip)──> data/kutipan-bps.json ──┘
```

- Kunci API hanya dipakai di GitHub Actions. Browser tidak pernah menerima kunci dan tidak memanggil API BPS.
- Nilai dari API selalu menggantikan kutipan. Perbedaan keduanya dicatat di bagian `api.selisih` pada dataset.
- Nilai di luar rentang wajar, tanpa sumber, atau ganda membuat build gagal.
- Bila API gagal, data valid terakhir tetap dipakai dan statusnya tampil di halaman Tentang Data. Tidak ada angka pengganti yang dibuat.

Data peta mengalir terpisah: API BPS → `data/api-kecamatan.json` → `public/data/kecamatan.json`, sedangkan batas wilayah ada di `public/geo/kecamatan-depok.geojson`. Batas hanya perlu diambil ulang bila BIG menerbitkan edisi baru: `npm run geo:fetch`.

Data Analytics Lab: API BPS → `data/api-lab.json`, digabung dengan PDRB riil dari dataset utama → `public/data/lab.json`. Perhitungan ada di `src/lib/statistik.ts` dan `src/lib/regresi.ts`, dan dicocokkan dengan statsmodels dan SciPy di `tests/lab.test.ts`.

## Struktur kode

```
pipeline/      pengambilan API, transformasi, penggabungan, pemeriksaan (Node)
data/          indikator dan metadata, kutipan tabel BPS, cache API
src/services/  pemuatan dataset + cache browser
src/lib/       akses data, format, insight, CSV, warna
src/charts/    komponen grafik
src/components/ kartu, tabel, filter, dialog, tata letak
src/pages/     satu berkas per halaman
tests/         tes otomatis
```

Dokumentasi lain: [Panduan API BPS](docs/PANDUAN-API-BPS.md) dan [Catatan data](docs/CATATAN-DATA.md).
