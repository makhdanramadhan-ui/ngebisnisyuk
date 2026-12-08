import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — Ngebisnisyuk!",
  description:
    "Penjelasan mengenai data yang dikumpulkan, diproses, dan disimpan oleh Ngebisnisyuk!.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#171721] text-[#EDEDF3]">
      <Navbar variant="auth" />
      <main className="mx-auto w-full max-w-[920px] flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="inline-block rounded-full bg-[#5266EB]/20 px-3 py-1 text-xs font-medium text-[#9CB4E8]">
            Legal &amp; Privasi
          </span>
          <h1 className="mt-3 text-3xl font-medium tracking-tight text-[#F4F5F9] sm:text-4xl">
            Kebijakan Privasi
          </h1>
          <p className="mt-2 text-xs text-[#C3C3CC]">
            Berlaku efektif sejak 8 Desember 2026 · Terakhir diperbarui: 8 Desember 2026
          </p>
        </div>

        <article className="mercury-card space-y-8 rounded-3xl p-6 text-sm leading-relaxed text-[#C3C3CC] sm:p-10">
          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">1. Ringkasan Layanan</h2>
            <p>
              <strong className="font-medium text-[#F4F5F9]">Ngebisnisyuk!</strong> adalah aplikasi
              perencanaan bisnis UMKM untuk pemetaan potensi lokasi, perhitungan skor peluang usaha,
              simulasi balik modal (BEP), saran strategi berbasis AI, dan daftar panduan izin usaha.
              Kebijakan Privasi ini menjelaskan data yang benar-benar dikumpulkan, diproses, dan
              disimpan oleh aplikasi kami.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">2. Data Akun &amp; Autentikasi</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-medium text-[#EDEDF3]">Login dengan Google:</strong> Saat
                Anda masuk menggunakan Google melalui Supabase Auth, kami menerima dan menyimpan
                nama, alamat email, serta URL foto profil (avatar) dari akun Google Anda.
              </li>
              <li>
                <strong className="font-medium text-[#EDEDF3]">Akun Email &amp; Kata Sandi:</strong>{" "}
                Jika Anda mendaftar dengan email, kami menyimpan nama lengkap, alamat email, serta
                kredensial autentikasi yang dikelola oleh Supabase Auth.
              </li>
              <li>
                <strong className="font-medium text-[#EDEDF3]">Cookie Sesi:</strong> Aplikasi hanya
                menggunakan cookie untuk menjaga sesi autentikasi Supabase Auth Anda. Kami tidak
                menggunakan cookie iklan atau pelacak pihak ketiga.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">
              3. Data Analisis Lokasi, Kompetitor, &amp; Pembatasan AI
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-medium text-[#EDEDF3]">Laporan Analisis:</strong> Setiap
                analisis lokasi menyimpan baris laporan di database (tabel{" "}
                <code className="font-mono text-xs text-[#9CB4E8]">reports</code>) berisi
                koordinat lokasi, radius analisis, alamat (bila tersedia), skor kategori usaha,
                rencana bisnis (jenis usaha, modal, target jika diisi), saran AI (jika dihasilkan),
                serta <code className="font-mono text-xs text-[#9CB4E8]">user_id</code> apabila Anda
                sedang masuk.
              </li>
              <li>
                <strong className="font-medium text-[#EDEDF3]">Kompetitor Manual:</strong>{" "}
                Kompetitor yang Anda tambahkan secara manual pada laporan disimpan bersama nama
                usaha, kategori, dan koordinatnya untuk menghitung ulang skor laporan.
              </li>
              <li>
                <strong className="font-medium text-[#EDEDF3]">Pembatasan Pemakaian AI:</strong>{" "}
                Untuk mencegah penyalahgunaan batas permintaan AI per jam, sistem mencatat hash
                tergarami (SHA-256) dari alamat IP permintaan ke tabel{" "}
                <code className="font-mono text-xs text-[#9CB4E8]">ai_usage</code> tanpa menyimpan
                alamat IP mentah pada tabel tersebut.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">
              4. Layanan Pihak Ketiga &amp; Infrastruktur
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-medium text-[#EDEDF3]">Hosting &amp; Penyimpanan:</strong>{" "}
                Aplikasi dijalankan di Vercel, sedangkan autentikasi dan basis data disimpan di
                Supabase (region Sydney).
              </li>
              <li>
                <strong className="font-medium text-[#EDEDF3]">Peta &amp; Geocoding:</strong>{" "}
                Pencarian alamat dan pengambilan data titik minat (POI) menggunakan layanan
                OpenStreetMap (Nominatim dan Overpass API). Hasil kueri Overpass dapat di-cache
                sementara di basis data untuk performa.
              </li>
              <li>
                <strong className="font-medium text-[#EDEDF3]">Saran Strategi AI:</strong> Saat
                Anda meminta saran AI, data lokasi, skor kategori, rencana bisnis, dan hasil
                simulasi balik modal (jika dijalankan) dikirimkan ke penyedia model AI (Groq, dengan
                cadangan Google Gemini) untuk menghasilkan rekomendasi.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">
              5. Sifat Informasi &amp; Perubahan Kebijakan
            </h2>
            <p>
              Saran AI serta daftar panduan izin usaha disediakan sebagai panduan umum untuk
              membantu perencanaan awal dan bukan merupakan nasihat hukum, pajak, atau keuangan
              profesional. Kebijakan ini dapat diperbarui sewaktu-waktu apabila ada perubahan pada
              cara aplikasi memproses data.
            </p>
          </section>

          <section className="space-y-2 border-t border-white/10 pt-6">
            <h2 className="text-lg font-medium text-[#F4F5F9]">6. Kontak</h2>
            <p>
              Pertanyaan terkait privasi atau permintaan penghapusan data akun dapat dikirimkan ke{" "}
              <a
                href="mailto:armaximus06@gmail.com"
                className="font-medium text-[#9CB4E8] hover:text-white hover:underline"
              >
                armaximus06@gmail.com
              </a>
              . Baca juga{" "}
              <Link
                href="/ketentuan"
                className="font-medium text-[#9CB4E8] hover:text-white hover:underline"
              >
                Syarat &amp; Ketentuan
              </Link>
              .
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
}
