# Rancangan Keamanan Ngebisnisyuk!

|                    |                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------- |
| Versi              | 1.1 (2026-12-23)                                                                              |
| Commit baseline    | `3ba6a8c`                                                                                     |
| Pemilik repositori | `makhdanramadhan-ui`                                                                          |
| Status             | Living document; tinjau ulang setiap perubahan arsitektur, autentikasi, data, atau deployment |

Dokumen ini memakai pendekatan STRIDE untuk aplikasi analisis lokasi bisnis offline dan online. Setiap ancaman dipasangkan dengan perlindungan yang diterapkan pada kode dan konfigurasi.

## 1. Ringkasan Sistem

Ngebisnisyuk! adalah aplikasi Next.js yang di-deploy ke Vercel dengan Supabase sebagai database, autentikasi, dan penyimpanan sesi AI. Browser pengguna berkomunikasi dengan API aplikasi. API memverifikasi sesi Supabase, menjalankan validasi, kuota, analisis deterministik, lalu memanggil layanan eksternal untuk data lokasi, AI, atau SerpAPI.

Komponen utama:

- `src/app/api`: route API untuk analisis, laporan, rencana online, berbagi, asisten AI, autentikasi, geocode, dan cron.
- `src/lib/auth`: sesi Supabase berbasis cookie dan redirect yang aman.
- `src/lib/supabase`: akses server ke Supabase, termasuk `SUPABASE_SERVICE_ROLE_KEY`; tidak boleh dikirim ke browser.
- `src/lib/ai`, `src/lib/scoring`, `src/lib/online`: validasi, kuota, scoring, dan pemanggilan layanan eksternal.
- `supabase/migrations`: skema, RLS, dan RPC `consume_quota`.
- `.github/workflows` dan `next.config.ts`: kontrol supply chain, header keamanan, dan deployment.

## 2. Aset dan Dampak

| Aset                               | Lokasi                                                       | Dampak jika bocor atau disalahgunakan                                           |
| ---------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Sesi dan identitas pengguna        | Cookie Supabase SSR, Supabase Auth                           | Akses akun, penyamaran identitas, pengungkapan riwayat bisnis                   |
| Laporan offline dan rencana online | Tabel `reports`, `online_plans`, `assistant_sessions`        | Kebocoran ide bisnis, lokasi, catatan, dan riwayat analisis                     |
| Tautan berbagi publik              | Tabel `report_shares`, `/share/[token]`                      | Akses publik ke snapshot; tautan dapat tersebar atau tersimpan di riwayat/log   |
| Kuota dan biaya layanan            | `ai_usage`, kuota per IP, tagihan Vercel/Supabase/AI/SerpAPI | Denial-of-Wallet atau penghentian layanan                                       |
| Secret aplikasi                    | Environment Vercel dan secret GitHub                         | Akses database penuh, pemanggilan AI, pemalsuan cron, atau perubahan repositori |
| Integritas data dan skor           | API tulis, RPC, migrasi Supabase                             | Manipulasi hasil analisis atau data pengguna lain                               |
| Ketersediaan aplikasi              | Vercel, Supabase, OSM/Nominatim/Overpass, AI, SerpAPI        | Halaman gagal dimuat atau analisis tidak dapat dibuat                           |
| Repositori dan pipeline            | GitHub Actions, Dependabot, CodeQL, Gitleaks, ZAP            | Supply-chain compromise atau deploy kode tidak sah                              |

## 3. Trust Boundaries

```mermaid
flowchart LR
  B["Browser pengguna"] -->|HTTPS, cookie sesi| E["Vercel Edge / Next.js"]
  E -->|Header keamanan, routing| A["API Route Handlers"]
  A -->|JWT pengguna / cookie| S["Supabase Auth"]
  A -->|Service role, hanya server| DB["Supabase Postgres + RLS"]
  A -->|Kuota atomik| Q["RPC consume_quota"]
  A -->|Geocode / POI| O["Nominatim / Overpass / tile OSM"]
  A -->|Prompt dan konteks terbatas| AI["Groq / Gemini"]
  A -->|Riset pasar online| P["SerpAPI"]
  B -->|HTTPS| T["Tile OSM / avatar Google"]
  CI["GitHub Actions"] -->|Build dan deploy| E
  CI -->|Scan dan laporan| SEC["CodeQL / Gitleaks / ZAP / Dependency Review"]
  O -->|Data eksternal tidak tepercaya| A
  AI -->|Output tidak tepercaya| A
  P -->|Snippet tidak tepercaya| A
```

Trust boundary utama:

1. Browser ke Vercel: semua input pengguna tidak tepercaya.
2. Vercel ke Supabase: service role melewati RLS, sehingga pengecekan kepemilikan di kode wajib benar.
3. API ke layanan eksternal: data lokasi, snippet pencarian, dan output AI tidak boleh diperlakukan sebagai instruksi tepercaya.
4. GitHub Actions ke produksi: secret dan izin workflow harus minimal.
5. Pengguna satu ke pengguna lain: RLS dan pengecekan `user_id` harus mencegah akses lintas akun.

## 4. Analisis STRIDE

### Spoofing

Ancaman:

- Penyerang memalsukan cookie sesi atau memakai sesi pengguna lain.
- Endpoint cron dipanggil tanpa hak untuk menjaga database tetap aktif atau memicu beban.
- Header IP seperti `X-Forwarded-For` dipalsukan untuk menghindari kuota.

Perlindungan:

- Supabase Auth memvalidasi pengguna melalui `getUser()`; cookie sesi hanya menjadi input, bukan bukti identitas.
- `safeNextPath` menolak URL absolut, protocol-relative, dan backslash untuk mencegah open redirect setelah login.
- Cron membandingkan token bearer dengan `CRON_SECRET` menggunakan `safeEqual` yang timing-safe dan fail-closed jika secret tidak ada.
- Rate limit memakai `x-vercel-forwarded-for` lalu `x-real-ip` di production; `x-forwarded-for` hanya fallback non-production.
- `IP_HASH_SALT` wajib ada di production dan tidak boleh kosong; tanpa salt, kuota gagal tertutup.

### Tampering

Ancaman:

- Pengguna mengubah ID laporan, rencana, atau tautan berbagi untuk mengakses data orang lain (IDOR).
- Penyerang mengirim URL berbahaya, koordinat di luar wilayah, atau payload JSON tidak valid.
- Prompt injection dari data eksternal mengubah perilaku asisten atau skor.

Perlindungan:

- Route laporan dan rencana online mengecek pemilik; route laporan mengembalikan `401`, `403`, atau `404` sesuai hasil `checkReportAccess`.
- RLS aktif untuk `reports`, `online_plans`, `assistant_sessions`, dan `report_shares`.
- Input API divalidasi dengan Zod; error validasi tidak menjalankan operasi lanjutan.
- `isSafeHttpUrl` dan `isShopUrl` menolak `javascript:`, `data:`, URL dengan kredensial, domain lookalike, HTTP polos, dan URL pencarian untuk input toko.
- `classifyCompetitorUrl` mencocokkan host persis atau subdomain sah untuk domain marketplace tepercaya, bukan pencocokan substring; loader benchmark membaca metadata dan isi file dari satu file descriptor yang sama.
- `isWithinIndonesia` menolak analisis lokasi di luar Indonesia sebelum akses database.
- Skor bisnis dihitung deterministik; output AI dipakai sebagai penjelasan dan tetap melewati validasi.
- `stripRawPois` membersihkan data POI sebelum respons/snapshot yang tidak memerlukannya.

### Repudiation

Ancaman:

- Pengguna menyangkal membuat, mengubah, atau mencabut laporan/rencana.

Perlindungan:

- Data utama memiliki `user_id`, timestamp, dan status arsip/favorit.
- Autentikasi, deployment, dan perubahan kode tercatat di log Supabase/Vercel/GitHub.
- Perubahan kode melalui commit dan pull request dapat dilacak.

### Information Disclosure

Ancaman:

- Service role key, API key AI/SerpAPI, `CRON_SECRET`, atau `IP_HASH_SALT` bocor ke browser, log, atau repositori.
- Data laporan atau rencana pengguna lain terungkap melalui API, snapshot, atau pesan error.
- Header keamanan tidak memadai sehingga XSS atau clickjacking dapat terjadi.

Perlindungan:

- Secret hanya dibaca di server dari environment; tidak ada import service role di komponen klien.
- `.gitignore`, Gitleaks, dan secret scanning GitHub membantu mencegah commit secret.
- Route publik berbagi hanya mengembalikan snapshot yang memang dibagikan dan mendukung pencabutan.
- `next.config.ts` mengirim HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, dan CSP. Production memakai `CSP_ENFORCE=true` sehingga yang dikirim adalah `Content-Security-Policy`; lokal tetap default Report-Only.
- CSP production tidak mengizinkan `'unsafe-eval'` dan membatasi `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`.
- Error konfigurasi dan autentikasi dipetakan ke pesan umum `503`. Error tak terduga menampilkan pesan umum `500`, sedangkan detailnya hanya dicatat di server.

### Denial of Service

Ancaman:

- Penyerang memanggil endpoint AI, pencarian toko, atau geocode berulang kali untuk menghabiskan kuota berbayar.
- Request besar atau JSON rusak memicu konsumsi CPU/memori.
- Ketergantungan pada satu penyedia eksternal membuat analisis gagal saat layanan tersebut down.

Perlindungan:

- Kuota per scope disimpan di `ai_usage` dan dikonsumsi secara atomik lewat RPC `consume_quota`.
- Geocode memakai scope `geocode` dengan default 60 request per jam per IP dan berhenti sebelum memanggil Nominatim saat kuota habis.
- IP di-hash dengan salt server sebelum disimpan; production fail-closed tanpa salt.
- Input dibatasi ukuran dan bentuknya dengan Zod; UI dan API menangani error layanan eksternal.
- Endpoint cron gagal tertutup tanpa token yang benar.

### Elevation of Privilege

Ancaman:

- Pengguna biasa memanggil aksi admin atau membaca data dengan service role.
- Workflow yang disusupi mendapat token GitHub terlalu luas.
- Dependensi berbahaya masuk melalui update otomatis.

Perlindungan:

- Tidak ada jalur service role dari browser; semua akses istimewa berada di route server.
- Workflow CI memakai izin minimal (`contents: read`, `security-events: write` untuk CodeQL); Dependabot dan Dependency Review aktif.
- CodeQL, Gitleaks, audit dependensi, SBOM, dan ZAP Baseline tersedia di pipeline.
- Dependabot version updates membuka PR, sehingga perubahan dependensi harus melewati CI dan review.

## 5. Skenario Serangan Prioritas

| Skenario                       | Jalur                                                | Mitigasi                                                                         | Bukti verifikasi                                                       |
| ------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| IDOR laporan                   | Pengguna B meminta `/api/reports/{id}` milik A       | Cek `user_id`, RLS, respons `403`/`404`                                          | `src/app/api/reports/route.test.ts`, `src/lib/supabase/shares.test.ts` |
| IDOR rencana online            | Pengguna B meminta `/api/online/plans/{id}` milik A  | `getOnlinePlanForUser` mengembalikan `forbidden`, respons `403`                  | `src/app/api/online/plans/[id]/route.test.ts`                          |
| Pemalsuan cron                 | Request tanpa atau dengan bearer salah               | `safeEqual`, fail-closed tanpa `CRON_SECRET`, `401`                              | `src/app/api/cron/keepalive/route.test.ts`                             |
| Denial-of-Wallet geocode       | Spam `/api/geocode`                                  | Kuota scope `geocode`, `429` sebelum Nominatim                                   | `src/app/api/geocode/route.test.ts`                                    |
| Analisis lokasi di luar negeri | POST `/api/analyze` dengan koordinat Tokyo           | `isWithinIndonesia`, `422`                                                       | `src/app/api/analyze/route.test.ts`                                    |
| URL toko berbahaya             | Input URL `javascript:`, domain lookalike, atau HTTP | `isSafeHttpUrl`, `isShopUrl`, klasifikasi host exact/subdomain                   | `src/lib/security/regression.test.ts`, `src/lib/online/engine.test.ts` |
| XSS dan clickjacking           | Konten pengguna/eksternal disisipkan ke halaman      | Escaping React, validasi URL, header keamanan, CSP enforced (`CSP_ENFORCE=true`) | Verifikasi header live dan smoke test publik/login manual              |
| Supply-chain                   | Dependensi rentan atau aksi berbahaya                | Dependabot, Dependency Review, CodeQL, Gitleaks, audit, SBOM                     | Workflow GitHub Actions                                                |

## 6. Status Verifikasi

- **CSP Production:** enforced melalui `CSP_ENFORCE=true`; header `Content-Security-Policy` aktif dan `Content-Security-Policy-Report-Only` tidak dikirim. Halaman publik, redirect guest, respons `401` API, inisiasi OAuth, dan alur login serta fitur utama telah diverifikasi.
- **CodeQL:** keempat alert code scanning untuk sanitasi host URL marketplace dan filesystem race sudah tertutup setelah commit `3ba6a8c`. Regression test ditambahkan di `src/lib/online/engine.test.ts` dan `src/lib/online/engine.loader.test.ts`.
- **ZAP Baseline:** berjalan terjadwal setiap minggu terhadap aplikasi produksi.
