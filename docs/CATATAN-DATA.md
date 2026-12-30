# Catatan data

## Asal data saat ini

Per 31 Desember 2026, dashboard memuat 1.780 angka: 1.718 diambil langsung dari API BPS (60 tabel) dan 62 dikutip dari tabel atau rilis BPS. Kutipan di `data/kutipan-bps.json` dibaca lewat hasil indeks pencarian, dan hanya dipakai bila API tidak menyediakan angkanya. Contohnya PDRB menurut lapangan usaha 2023, inflasi 2025, dan pengangguran usia muda 2024.

**Sebelum dipresentasikan, cocokkan angka kutipan dengan halaman aslinya.** Di halaman Tentang Data, unduh semua data lalu saring kolom "Cara pengambilan".

Kutipan yang punya padanan di API cocok semua, kecuali penduduk 2022 (versi proyeksi berbeda) dan pembulatan jumlah penduduk miskin 2025.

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
- **Dua versi IPM dipisahkan.** Versi Long Form SP2020 dipakai sebagai angka utama. Versi SP2010 disimpan sebagai indikator terpisah.
- **Dasar perhitungan penduduk berubah setelah Sensus Penduduk 2020.** Angka 2020 di tabel lama 2.484.186, sedangkan 2022 di tabel baru 2.123.349. Ini bukan penurunan penduduk. Garis grafik diputus, termasuk untuk kepadatan, laju penduduk, dan PDRB per kapita.
- **Satuan tabel penduduk Jawa Barat (tabel 36) kadang salah tulis.** Tertulis "ribu jiwa", tetapi isi sebagian tahun sudah dalam jiwa. Program membetulkannya hanya bila tidak ambigu.
- **Inflasi hanya ada untuk Desember 2023 dan Desember 2025.**
- **Peta kecamatan bersifat skematik**, bukan batas wilayah sebenarnya.

## Yang sengaja tidak ditampilkan

- Total tenaga kesehatan. BPS hanya memberi angka per profesi, jadi dashboard tidak menjumlahkannya sendiri.
- Penduduk 2021, karena tidak ada di tabel BPS yang dipakai.
