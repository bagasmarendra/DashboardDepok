# Catatan data

## Asal data saat ini

Semua nilai di `data/kutipan-bps.json` dikutip pada 30 Desember 2026 dari tabel dan rilis di situs bps.go.id melalui hasil indeks pencarian, karena situs BPS menolak akses otomatis dari lingkungan pengembangan. Setiap nilai menyimpan tautan halaman sumbernya.

**Sebelum dipresentasikan, cocokkan beberapa angka utama dengan halaman aslinya.** Tautannya ada di bawah setiap grafik. Setelah API terhubung, nilai API menggantikan kutipan dan perbedaannya dicatat otomatis.

## Pemeriksaan yang sudah dilakukan

| Pemeriksaan | Hasil |
| --- | --- |
| Jumlah kelompok umur 2023 dibanding total resmi | Selisih karena pembulatan saja |
| Laki-laki + perempuan 2025 | Tepat 2.167.961 |
| Jumlah 11 kecamatan 2018 | Tepat 2.330.333 |
| Jumlah lapangan usaha PDRB 2023 dibanding total | 55.221,83 dan 55.221,82 miliar rupiah |
| IPM 2024 dihitung ulang dari empat komponennya | 83,05, sama dengan angka resmi |

## Yang perlu diketahui

- **Penduduk 2024 ke 2025 tidak dibandingkan.** Selisihnya hanya 0,20%, sedangkan laju resmi 2025 adalah 1,12%. Dua tabel itu tampaknya memakai dasar proyeksi berbeda, sehingga garis grafiknya diputus.
- **Tahun 2024 untuk kemiskinan (2,34%) dan pertumbuhan ekonomi (5,47%) disimpulkan.** Halaman BPS Kota Depok tidak menuliskan tahunnya. Keduanya tampil bersama TPT 6,27% dan IPM 83,05 yang tercatat sebagai data 2024 di tabel lain.
- **Dua versi IPM dipisahkan.** Versi Long Form SP2020 dipakai sebagai angka utama. Versi SP2010 hanya dipakai untuk perbandingan antarkota 2024.
- **Penduduk per kecamatan baru tersedia untuk 2018** dan memakai proyeksi lama.
- **Data Kota Tangerang Selatan terbatas** pada penduduk dan kemiskinan.
- **Peta kecamatan bersifat skematik**, bukan batas wilayah sebenarnya.

## Yang sengaja tidak ditampilkan

- Satu kelompok angka yang diduga tahun 2022 (TPT 7,82; kemiskinan 2,53; IPM 81,86; pertumbuhan ekonomi 5,24), karena tahunnya tidak bisa dipastikan.
- IPM Tangerang Selatan 2024 (82,89), karena versi metodenya tidak jelas.
- APM, APK, rumah sakit umum, puskesmas, tenaga kesehatan, kepadatan per kecamatan, serta jumlah orang bekerja dan menganggur. Dashboard menulis "Data belum tersedia" dan menautkan tabel resminya.
