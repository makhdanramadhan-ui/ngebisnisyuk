# Security Policy

## Supported Versions

| Version                                | Supported |
| -------------------------------------- | --------- |
| `master` / deployment produksi terbaru | Ya        |
| Commit atau fork lama                  | Tidak     |

Perbaikan keamanan diterapkan ke `master` dan deployment Vercel yang aktif. Pengguna yang menjalankan fork atau deployment sendiri bertanggung jawab memperbarui dependensi dan konfigurasi rahasianya.

## Melaporkan Kerentanan

Jangan membuka issue publik, diskusi publik, atau pull request yang memuat detail eksploit, data pengguna, atau secret.

1. Jika tombol **Report a vulnerability** (GitHub Private Vulnerability Reporting) sudah tersedia di tab **Security** repositori, gunakan jalur tersebut.
2. Jika belum tersedia, kirim pesan langsung melalui GitHub kepada pemilik repositori, [@makhdanramadhan-ui](https://github.com/makhdanramadhan-ui).

Sertakan sebanyak mungkin informasi yang aman dibagikan:

- komponen, endpoint, atau halaman yang terdampak;
- langkah reproduksi dan prasyarat;
- dampak yang diperkirakan;
- bukti minimal, misalnya tangkapan layar tanpa data pribadi dan tanpa token aktif;
- saran mitigasi jika ada.

Jangan menyertakan secret yang masih aktif, token sesi, data akun milik orang lain, atau data pribadi dalam laporan.

## Dalam Lingkup

- autentikasi dan manajemen sesi;
- otorisasi, IDOR, dan isolasi data antar-akun, termasuk RLS Supabase;
- API aplikasi, validasi input, rate limit/kuota, dan penanganan error;
- tautan berbagi publik, pencabutan tautan, dan snapshot yang dibagikan;
- header keamanan, CSP, dan konfigurasi deployment;
- workflow CI/CD, dependensi, serta kebocoran secret di repositori;
- penyimpanan atau pemrosesan data lokasi dan bisnis pengguna.

## Di Luar Lingkup

- pengujian volume tinggi, DoS, atau spam yang mengganggu layanan;
- rekayasa sosial terhadap pemilik atau pengguna;
- kerentanan pada layanan pihak ketiga (Vercel, Supabase, OpenStreetMap/Nominatim/Overpass, penyedia AI, SerpAPI, Google) tanpa dampak langsung yang dapat dibuktikan pada aplikasi ini;
- laporan otomatis tanpa dampak yang dapat direproduksi;
- akses yang memerlukan kompromi perangkat, browser, atau akun pengguna.

## Prinsip Penelitian yang Aman

Penelitian yang dilakukan dengan niat baik dan menghormati privasi akan ditangani secara serius. Hindari mengakses, mengubah, menyimpan, atau membagikan data milik orang lain; gunakan akun dan data uji milik sendiri; hentikan pengujian segera setelah dampak terbukti; dan jangan menuntut imbalan sebagai syarat pelaporan.

## Penanganan

Repo ini dikelola secara best effort tanpa SLA. Laporan akan ditinjau, dampaknya diverifikasi, lalu perbaikan dan pengungkapan yang wajar dilakukan sesuai risiko. Kredit dapat diberikan jika pelapor menginginkan.

## Kontrol Keamanan Saat Ini

- CI, CodeQL, Gitleaks, Dependency Review, Dependabot, audit dependensi, dan SBOM tersedia melalui GitHub Actions.
- Regression test keamanan dijalankan dengan `npm test`.
- Header keamanan dan CSP dikonfigurasi di `next.config.ts`; Production memakai `CSP_ENFORCE=true` (enforced), sedangkan lokal default Report-Only.
- Remaining risk dan batasan kontrol didokumentasikan di `docs/THREAT_MODEL.md`.
