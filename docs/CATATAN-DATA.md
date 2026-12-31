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

## Peta kecamatan

- **Batas wilayah:** Badan Informasi Geospasial, layanan `BATAS_KECAMATAN_AR`, edisi Juni 2026. Disederhanakan menjadi 76 KB. Luas tiap poligon dicocokkan dengan luas BPS; selisih terbesar Limo, sekitar 4%.
- **Penghubung:** kode wilayah BPS (`3276050` = Beji), dipetakan ke kode Kemendagri milik BIG di `src/lib/kecamatan.ts`. Baris tabel BPS ditolak bila nomor dan namanya tidak menunjuk kecamatan yang sama.
- **Statistik:** 33 tabel API BPS Kota Depok, daftar di `pipeline/sources-kecamatan.ts`. Tidak ada sumber selain BPS. Estimasi IPM kecamatan dari Pemkot Depok sengaja tidak dipakai.
- **Penduduk per kecamatan** tersedia 2015–2020 dan 2024–2025. Angka 2015–2019 proyeksi lama, 2020 hasil sensus, 2024–2025 proyeksi baru. Ketiganya tidak disambung.
- **Dihitung dashboard:** murid per guru, persentase keluarga dikepalai perempuan, dan ukuran per 10.000 penduduk. Pembilang dan penyebut selalu dari tahun yang sama.
- **Isian kosong** ditulis "Tidak ada isian", tidak diganti nol. Contohnya rumah sakit umum di Cipayung dan Limo sejak 2023, serta guru SD Pancoran Mas 2021–2022.
- **Total yang salah ketik ditahan.** Total perawat 2024 di tabel BPS tertulis 5, padahal jumlah kecamatannya 4.685. Total kota yang lebih kecil daripada jumlah kecamatannya otomatis tidak ditampilkan.
- **Lonjakan yang perlu dicek ke BPS:** perawat Beji 916 (2024) menjadi 421 (2025), dan peserta KB Sawangan 6.965 (2023) menjadi 18.888 (2024).
- **Belum tersedia per kecamatan:** kemiskinan, pengangguran, PDRB, IPM, dan angka partisipasi sekolah.

## Depok Analytics Lab

- **Analisis:** regresi kuadrat terkecil ln(PDRB riil) terhadap tahun, dengan patahan pada 2020 (garis boleh turun dan berganti kemiringan). Patahan dipakai hanya bila ada minimal tiga tahun data di setiap sisi.
- **Data:** PDRB atas dasar harga konstan 2010 dari tabel BPS Jawa Barat (var 101). Tahun 2014 kosong di tabel itu, jadi diambil dari tabel BPS Kota Depok (var 48). Nilai kedua tabel sama untuk tahun-tahun lain.
- **Data triwulanan** (var 83 dan 726) tidak masuk ke model. Dipakai hanya untuk menguji prediksi tahun berjalan.
- **Mengapa bukan penduduk:** untuk 2020 BPS punya dua angka, 2.484.186 jiwa (proyeksi lama) dan 2.046.831 jiwa (dasar Sensus 2020). Regresi 2010–2020 memberi R² 0,9996, tetapi ramalannya untuk 2025 sekitar 31% di atas angka BPS.
- **Angka sementara:** menurut catatan tabel BPS, tahun terakhir berstatus sangat sementara dan tahun sebelumnya sementara.
- **Hasil model bukan angka resmi BPS**, dan selalu diberi label prediksi atau estimasi model, termasuk di berkas CSV.
