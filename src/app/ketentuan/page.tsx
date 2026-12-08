import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan — Ngebisnisyuk!",
  description: "Syarat dan ketentuan penggunaan layanan Ngebisnisyuk!.",
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#171721] text-[#EDEDF3]">
      <Navbar variant="auth" />
      <main className="mx-auto w-full max-w-[920px] flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="inline-block rounded-full bg-[#5266EB]/20 px-3 py-1 text-xs font-medium text-[#9CB4E8]">
            Legal &amp; Ketentuan
          </span>
          <h1 className="mt-3 text-3xl font-medium tracking-tight text-[#F4F5F9] sm:text-4xl">
            Syarat &amp; Ketentuan
          </h1>
          <p className="mt-2 text-xs text-[#C3C3CC]">
            Berlaku efektif sejak 8 Desember 2026 · Terakhir diperbarui: 8 Desember 2026
          </p>
        </div>

        <article className="mercury-card space-y-8 rounded-3xl p-6 text-sm leading-relaxed text-[#C3C3CC] sm:p-10">
          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">1. Penerimaan Ketentuan</h2>
            <p>
              Dengan mengakses atau menggunakan{" "}
              <strong className="font-medium text-[#F4F5F9]">Ngebisnisyuk!</strong>, Anda menyetujui
              Syarat &amp; Ketentuan ini serta{" "}
              <Link
                href="/privasi"
                className="font-medium text-[#9CB4E8] hover:text-white hover:underline"
              >
                Kebijakan Privasi
              </Link>
              . Jika Anda tidak menyetujui ketentuan ini, harap hentikan penggunaan layanan.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">2. Ruang Lingkup Layanan</h2>
            <p>
              Ngebisnisyuk! menyediakan alat bantu analisis lokasi usaha di wilayah Indonesia,
              perhitungan skor peluang berdasarkan data OpenStreetMap, penambahan kompetitor manual,
              simulasi balik modal (BEP), rekomendasi strategi AI (melalui Groq / Google Gemini),
              dan daftar panduan perizinan usaha.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">
              3. Akun Pengguna &amp; Penggunaan Wajar
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Anda dapat masuk menggunakan akun Google (melalui Supabase Auth) atau mendaftar
                menggunakan email dan kata sandi.
              </li>
              <li>
                Anda bertanggung jawab menjaga kerahasiaan akun serta kebenaran data rencana usaha
                dan kompetitor manual yang Anda masukkan.
              </li>
              <li>
                Permintaan saran AI dibatasi per jam menggunakan hash IP tergarami untuk menjaga
                ketersediaan layanan bagi semua pengguna. Anda dilarang melakukan otomasi berlebih
                atau mencoba melewati pembatasan tersebut.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">
              4. Penafian &amp; Batasan Tanggung Jawab
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-medium text-[#EDEDF3]">Panduan Umum:</strong> Daftar
                panduan izin usaha, skor peluang lokasi, simulasi keuangan, dan saran AI bersifat
                informasi serta panduan umum semata, bukan nasihat hukum, pajak, investasi, atau
                keuangan resmi.
              </li>
              <li>
                <strong className="font-medium text-[#EDEDF3]">Verifikasi Resmi:</strong> Sebelum
                mengambil keputusan usaha atau mengurus perizinan, Anda tetap wajib memverifikasi
                ketentuan terbaru kepada instansi berwenang (seperti OSS/BKPM maupun pemerintah
                daerah setempat).
              </li>
              <li>
                <strong className="font-medium text-[#EDEDF3]">Ketersediaan Data:</strong> Data peta
                dan POI bergantung pada OpenStreetMap (Nominatim &amp; Overpass API) sehingga
                kelengkapan data di lapangan dapat berbeda dengan kondisi terkini.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium text-[#F4F5F9]">5. Perubahan Ketentuan</h2>
            <p>
              Kami dapat memperbarui Syarat &amp; Ketentuan ini dari waktu ke waktu sesuai
              perkembangan fitur dan kebutuhan operasional layanan.
            </p>
          </section>

          <section className="space-y-2 border-t border-white/10 pt-6">
            <h2 className="text-lg font-medium text-[#F4F5F9]">6. Kontak</h2>
            <p>
              Untuk pertanyaan mengenai ketentuan penggunaan layanan, silakan hubungi{" "}
              <a
                href="mailto:armaximus06@gmail.com"
                className="font-medium text-[#9CB4E8] hover:text-white hover:underline"
              >
                armaximus06@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
}
