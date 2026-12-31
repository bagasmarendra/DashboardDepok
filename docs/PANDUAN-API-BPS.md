# Panduan API BPS

> **Status:** API BPS sudah terhubung dengan kunci yang sah. Hasil pengambilan terakhir dan daftar tabel yang bermasalah tampil di halaman **Tentang Data**.

## Memasang kunci

1. Daftar atau masuk di <https://webapi.bps.go.id/developer/>, lalu buat aplikasi untuk mendapat kunci (*App ID*).
2. Di repository GitHub, buka **Settings → Secrets and variables → Actions → New repository secret**.
3. Isi nama `BPS_API_KEY`, tempel kunci sebagai nilainya, lalu simpan.
4. Buka **Actions → Perbarui data dan deploy → Run workflow**.
5. Setelah selesai, buka halaman **Tentang Data**. Statusnya harus "API BPS terhubung" atau "terhubung sebagian". Pengambilan memakan waktu sekitar 10 menit karena BPS membatasi jumlah permintaan.

Jangan menulis kunci di kode, di issue, atau di berkas `.env` yang ikut ter-commit. Berkas `.env` sudah dikecualikan oleh `.gitignore`. Bila kunci pernah bocor, buat kunci baru di situs BPS.

## Mencoba dari komputer sendiri

Salin `.env.example` menjadi `.env`, isi kuncinya, lalu jalankan:

```bash
npm run data:fetch
```

Hasilnya:

- `data/api-bps.json`: nilai yang lolos pemeriksaan, status, dan daftar masalah.
- `data/api-kecamatan.json`: hal yang sama untuk peta kecamatan.
- `data/api-lab.json`: PDRB riil 2010–2014 dan triwulanan untuk Depok Analytics Lab.
- `data/katalog-variabel.json`: semua variabel yang disediakan BPS untuk tiap daerah.

Semua berkas ini tidak berisi kunci dan aman di-commit.

## Bila ada masalah

| Gejala | Kemungkinan penyebab | Tindakan |
| --- | --- | --- |
| Status "API BPS belum dihubungkan" | Secret belum ada, atau workflow belum dijalankan setelah secret dipasang | Pastikan namanya persis `BPS_API_KEY`, lalu jalankan workflow secara manual |
| Pesan "Invalid API KEY" atau "key must be alphanumeric" | Kunci salah, belum aktif, atau tersalin dengan spasi | Salin ulang kunci dari situs BPS dan perbarui secret |
| HTTP 403 atau batas waktu habis di GitHub Actions, tetapi berhasil di komputer sendiri | Server BPS menolak alamat IP GitHub | Jalankan `npm run data:fetch` di komputer sendiri, commit folder `data/`, lalu push. Situs akan terbit dengan data baru |
| Pesan "HTTP 429" atau "batas jumlah permintaan" | Terlalu banyak permintaan dalam waktu singkat | Program menunggu lalu mencoba lagi sendiri. Bila tetap gagal, tunggu beberapa jam sebelum menjalankan workflow lagi |
| Sebagian tabel "tidak tersedia" | BPS belum mengisi tabel itu untuk tahun tersebut | Tidak perlu tindakan. Dashboard memakai data terakhir atau menulis "belum tersedia" |
| "Tidak ada tabel berjudul…", "Ada beberapa tabel yang mirip", atau "tidak ada baris yang cocok" | BPS mengubah nomor atau nama tabel | Cari tabel yang benar di `data/katalog-variabel.json`, lalu perbarui `varId` atau `judul` di `pipeline/sources.ts` |
| Masalah "di luar rentang wajar" (nilai ditolak dan tidak ditampilkan) | Satuan tabel berubah, misalnya dari jiwa menjadi ribu jiwa | Periksa tabel asli di BPS. Sesuaikan `skala` di `pipeline/sources.ts`. Jangan memperlebar rentang tanpa memeriksa |
| Jadwal mingguan berhenti | GitHub menonaktifkan jadwal bila repository lama tidak aktif | Buka tab Actions dan aktifkan kembali workflow |

## Menambah indikator

1. Tambahkan keterangan indikator di `data/indikator.json` (nama, istilah resmi, definisi, satuan, rentang wajar).
2. Tambahkan tabel sumbernya di `pipeline/sources.ts`. Nomor variabel bisa dicari di `data/katalog-variabel.json`.
3. Jalankan `npm run data:fetch`, lalu `npm run build`.

Indikator baru otomatis muncul di halaman Tentang Data. Untuk menampilkannya di halaman tertentu, pakai `<KartuTren id="..." />` atau `<KartuBanding id="..." />`.

## Mengapa browser tidak memanggil API langsung?

Kunci API BPS dikirim di dalam alamat permintaan. Bila dipanggil dari browser, siapa pun dapat melihat kuncinya. Karena itu data diambil di GitHub Actions, dan browser hanya membaca hasilnya.
