# Ngebisnisyuk!

**Cek persaingan sebelum buka usaha.**

Ngebisnisyuk! menggabungkan peta pesaing, simulasi keuangan, daftar periksa izin, dan Asisten AI dalam satu aplikasi. Calon pelaku UMKM di Indonesia dapat menilai lokasi dan harga jual sebelum mengeluarkan modal.

_IT Competition 2026 — Cabang Web Development_

[**Buka aplikasi**](https://ngebisnisyuk.vercel.app/) · [Dokumentasi API](docs/API.md) · [Rancangan keamanan](docs/SECURITY_DESIGN.md)

## Keunggulan

- **Dua model usaha dalam satu akun.** Pengguna dapat merencanakan toko fisik berdasarkan lokasi dan toko daring di Shopee atau Tokopedia.
- **32 kategori usaha fisik.** Setiap lokasi mendapat skor 0 sampai 100 dari perbandingan sumber permintaan dan jumlah pesaing.
- **281 sampel produk dalam 20 kelompok.** Penjual dapat membandingkan harga dan melihat margin setelah komisi, iklan, serta kemasan.
- **Perhitungan terbuka.** Rumus aplikasi menghitung skor, titik impas, dan arus kas 12 bulan. Asisten AI menjelaskan hasilnya berdasarkan rencana pengguna.
- **Laporan siap dibagikan.** Pengguna dapat mengunduh PDF dalam bahasa Indonesia atau Inggris dan membagikan tautan baca-saja.
- **Keamanan diuji otomatis.** Lima alur GitHub Actions memeriksa kode, dependensi, kredensial, dan aplikasi produksi.

## Memilih mode usaha

| Mode                              | Data yang dimasukkan                                                       | Hasil yang bisa diperiksa                                                             |
| --------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Offline** · `/planning/offline` | Jenis usaha, titik pada peta, dan radius 0,5, 1, atau 2 km                 | Peta pesaing, indikator permintaan, skor peluang lokasi, dan peringkat kategori usaha |
| **Online** · `/planning/online`   | Produk, Shopee atau Tokopedia, harga jual, harga pokok, kemasan, dan iklan | Perbandingan harga pesaing, rincian biaya per unit, margin, dan skor peluang produk   |

Buka `/planning` untuk membuat rencana atau `/dashboard` untuk meninjau rencana tersimpan. Klik grafik di dasbor untuk melihat rincian biaya, pesaing, atau arus kas. Pengguna bisa menyimulasikan waktu balik modal, memeriksa izin usaha, berkonsultasi dengan Asisten AI, mengunduh PDF, dan membagikan laporan melalui tautan yang bisa dicabut.

### Cara membaca hasil

- **Lokasi usaha.** Aplikasi membandingkan sumber permintaan di sekitar lokasi, seperti sekolah dan kantor, dengan jumlah pesaing. Aplikasi menyimpan hasil pencarian Overpass selama tujuh hari. Skor membantu pengguna memprioritaskan lokasi terbaik untuk disurvei.
- **Penjualan daring.** Aplikasi memakai [data acuan 20 kategori produk](data/online-benchmarks.json). Pencarian produk khusus melalui SerpAPI memperluas perbandingan ke produk di luar kategori tersebut.
- **Simulasi keuangan.** Pengguna memasukkan asumsi penjualan harian. Simulator menghitung jumlah unit yang perlu terjual untuk menutup biaya tetap. Hasilnya mencakup laba bulanan, waktu balik modal, dan tiga skenario penjualan.
- **Saran AI.** Modul perhitungan menghasilkan skor dan proyeksi. Asisten AI membaca hasil tersebut untuk menyusun strategi dan menyarankan langkah berikutnya.

## Tech stack

| Bagian                   | Teknologi dan peran                                                                                                          |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Aplikasi web dan API     | Next.js 16.5.0 dengan App Router dan Route Handlers, React 19.3.1, TypeScript 5.9 dalam mode ketat                           |
| Tampilan                 | Tailwind CSS 4.3.3, Turbopack, Lucide React, dan Three.js untuk ilustrasi 3D                                                 |
| Formulir dan data        | React Hook Form untuk formulir, Zod untuk validasi, TanStack Query untuk pengambilan dan penyimpanan sementara data di klien |
| Peta dan lokasi          | Leaflet dan React Leaflet untuk peta, Nominatim untuk pencarian alamat, Overpass API untuk data OpenStreetMap                |
| Analisis daring          | Data acuan dalam JSON dan Google Shopping melalui SerpAPI untuk pencarian harga terbaru                                      |
| Akun dan penyimpanan     | Supabase Auth dengan `@supabase/ssr`, PostgreSQL dengan Row Level Security (RLS), dan `@supabase/supabase-js`                |
| Grafik dan laporan       | Recharts untuk grafik interaktif dan `@react-pdf/renderer` untuk ekspor PDF                                                  |
| AI                       | Groq (`groq-sdk`) dan Google Gemini (`@google/genai`) untuk saran bisnis dan percakapan                                      |
| Pengujian dan deployment | Vitest, ESLint, Prettier, GitHub Actions, dan Vercel                                                                         |

Versi paket yang terpasang melalui `npm ci` mengikuti [package-lock.json](package-lock.json). Daftar dependensi dan perintah proyek ada di [package.json](package.json).

## Menjalankan aplikasi secara lokal

Gunakan Node.js 22 dan npm seperti pada [alur CI](.github/workflows/ci.yml). Siapkan proyek Supabase untuk autentikasi dan penyimpanan laporan.

### 1. Unduh proyek dan pasang dependensi

```bash
git clone https://github.com/makhdanramadhan-ui/ngebisnisyuk.git
cd ngebisnisyuk
npm ci
```

### 2. Siapkan Supabase

1. Jalankan **semua berkas SQL** di [supabase/migrations](supabase/migrations/) melalui SQL Editor Supabase, dari nomor terkecil ke terbesar. Migrasi ini mencakup laporan lokasi, rencana daring, pembatasan kuota, tautan berbagi, dan sesi asisten.
2. Aktifkan autentikasi email dan kata sandi. Jika ingin menggunakan login Google, aktifkan juga penyedia Google di Supabase Auth.
3. Pada pengaturan URL Supabase Auth, tambahkan `http://localhost:3000/auth/callback` ke daftar URL pengalihan. Tambahkan juga URL dengan domain produksi saat aplikasi dipublikasikan.

### 3. Isi konfigurasi lokal

Salin [.env.example](.env.example) menjadi `.env.local` di direktori utama proyek.

```bash
cp .env.example .env.local
```

Di PowerShell, gunakan `Copy-Item .env.example .env.local`. Isi tiga variabel Supabase berikut agar pengguna bisa masuk dan menyimpan rencana.

| Variabel                    | Kegunaan                                                                      |
| --------------------------- | ----------------------------------------------------------------------------- |
| `SUPABASE_URL`              | URL proyek Supabase                                                           |
| `SUPABASE_PUBLISHABLE_KEY`  | Kunci publik untuk autentikasi dan sesi                                       |
| `SUPABASE_SERVICE_ROLE_KEY` | Kunci administratif khusus server untuk menyimpan laporan dan mengelola kuota |

Konfigurasi tambahan bergantung pada fitur yang digunakan.

| Fitur                   | Konfigurasi                                                                                                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Saran dan Asisten AI    | Isi `GROQ_API_KEY` atau `GEMINI_API_KEY`. Jika keduanya tersedia, aplikasi mencoba Groq lebih dahulu. `GROQ_MODEL` dan `GEMINI_MODEL` memilih model. Kunci cadangan memakai akhiran `_API_KEY_FALLBACK`. |
| Pencarian harga terbaru | Isi `SERPAPI_API_KEY` untuk mengaktifkan pencarian melalui Google Shopping.                                                                                                                              |
| Pembatasan permintaan   | Tetapkan `IP_HASH_SALT` acak dan rahasia di produksi. Lihat variabel berakhiran `_RATE_LIMIT_PER_HOUR` di [.env.example](.env.example) untuk mengatur kuota.                                             |
| Pemeliharaan            | Tetapkan `CRON_SECRET` untuk mengamankan `/api/cron/keepalive`. [Vercel Cron](vercel.json) menjalankannya setiap hari pukul 03.00 UTC untuk memeriksa basis data dan menghapus cache kedaluwarsa.        |

> Simpan kunci rahasia hanya di `.env.local` atau konfigurasi server. Next.js dapat menyertakan nilai berawalan `NEXT_PUBLIC_` dalam kode yang diunduh browser.

### 4. Jalankan dan periksa hasil

```bash
npm run dev
```

Buka [localhost:3000](http://localhost:3000), daftar atau masuk, lalu buat rencana usaha.

**Coba simulasi kedai kopi.** Pilih **Bisnis Offline**, tentukan lokasi, jalankan analisis, lalu buka **Kurva Arus Kas & BEP** di dasbor. Masukkan modal Rp13.000.000, biaya tetap Rp5.200.000 per bulan, harga jual Rp18.000, biaya variabel Rp8.000 per cangkir, dan 26 hari buka. Bandingkan hasilnya dengan dua skenario berikut.

| Penjualan per hari | Laba bersih per bulan | Waktu balik modal |
| ------------------ | --------------------- | ----------------- |
| 20 cangkir         | Rp0 (impas)           | Belum tercapai    |
| 25 cangkir         | Rp1.300.000           | 10 bulan          |

## Pengujian dan pemeliharaan

Jalankan perintah berikut dari direktori utama setelah memasang dependensi.

```bash
npx next typegen
npm run lint
npm run typecheck
npm test
npm run build
```

Gunakan `npm start` untuk menjalankan hasil build dan `npm run format:check` untuk memeriksa format berkas.

| Perintah data                            | Fungsi                                                                                       |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `npm run snapshots`                      | Mengambil data Overpass untuk lokasi demo dan memperbarui [data/snapshots](data/snapshots/). |
| `npm run calibrate`                      | Menghitung ulang parameter skor lokasi di [data/calibration.json](data/calibration.json).    |
| `npm run online:benchmarks -- --dry-run` | Memeriksa data pembanding produk tanpa menulis ulang berkas acuan.                           |

## Struktur kode

- [src/app](src/app/) memuat halaman, alur autentikasi, dan [endpoint API](src/app/api/).
- [src/components](src/components/) memuat peta, formulir perencanaan, dasbor, dan tampilan laporan.
- [src/lib/osm](src/lib/osm/) mengambil data lokasi. [src/lib/scoring](src/lib/scoring/) menghitung skor peluang usaha fisik. Jika Overpass gagal, aplikasi memakai cache yang ada atau [data contoh](data/snapshots/) untuk lokasi demo yang cocok.
- [src/lib/online/engine.ts](src/lib/online/engine.ts) menghitung margin, skor produk, dan proyeksi laba usaha daring.
- [src/lib/finance](src/lib/finance/) menghitung titik impas, waktu balik modal, dan skenario penjualan.
- [src/lib/ai](src/lib/ai/) mengatur penyedia AI, percakapan, dan kuota. [src/lib/supabase](src/lib/supabase/) menangani akses basis data.
