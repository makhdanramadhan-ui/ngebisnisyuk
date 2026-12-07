"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  MapPin,
  Sparkles,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { fetchCurrentSession } from "@/lib/auth/client";
import { cn } from "@/lib/client/format";

const LocationScoutDiorama = dynamic(
  () => import("@/components/three/LocationScoutDiorama").then((mod) => mod.LocationScoutDiorama),
  {
    ssr: false,
    loading: () => (
      <div className="mercury-card flex h-[280px] w-full items-center justify-center rounded-3xl border border-white/10 bg-[#1E1E2A] text-sm text-[#C3C3CC] sm:h-[340px] lg:h-[420px]">
        Menyiapkan peta lokasi 3D...
      </div>
    ),
  },
);

const FEATURES = [
  {
    icon: MapPin,
    title: "Pemetaan Potensi Lokasi",
    desc: "Pahami lingkungan sekitar calon tempat usaha Anda—mulai dari pusat keramaian, sumber pelanggan, hingga usaha sejenis di radius 0,5–2 km.",
  },
  {
    icon: BarChart3,
    title: "Skor Peluang & Rekomendasi Usaha",
    desc: "Dapatkan skor objektif 0–100 dan rekomendasi jenis usaha paling cocok berdasarkan kampus, sekolah, kantor, permukiman, faskes, dan transportasi.",
  },
  {
    icon: Calculator,
    title: "Simulasi Modal & Balik Modal (BEP)",
    desc: "Rencanakan modal awal, harga jual, biaya bulanan, dan estimasi waktu balik modal dari target penjualan harian Anda sendiri.",
  },
  {
    icon: Sparkles,
    title: "AI Business Advisor + Checklist Izin",
    desc: "Dapatkan strategi membangun bisnis yang merujuk langsung pada data hitungan Anda, lengkap dengan daftar izin resmi OSS-RBA dan Halal.",
  },
  {
    icon: FileText,
    title: "Laporan Rencana Bisnis & Ekspor PDF",
    desc: "Simpan seluruh rencana bisnis di akun Anda, bagikan ke rekan atau investor, dan unduh dokumen PDF ringkas siap cetak.",
  },
] as const;

const REPORT_FEATURE_GROUPS = [
  {
    icon: MapPin,
    title: "Analisis Lokasi & Kompetitor",
    items: [
      "Peta interaktif usaha sejenis di radius 0,5 / 1 / 2 km dari data OpenStreetMap",
      "Tambah kompetitor yang belum tercatat di peta secara manual",
      "Faktor permintaan sekitar: kampus, sekolah, kantor, permukiman, faskes & transportasi",
      "Skor peluang & peringkat 8 jenis usaha lengkap dengan grafik perbandingan",
    ],
  },
  {
    icon: Calculator,
    title: "Simulasi Modal & Balik Modal",
    items: [
      "Hitung laba kotor per unit & laba bersih bulanan dari harga jual, HPP, dan biaya rutin",
      "Estimasi lama balik modal (BEP) dan jumlah penjualan impas per bulan",
      "Status untung / impas / rugi beserta peringatan bila harga jual di bawah HPP",
      "Simulasi tersimpan otomatis per laporan",
    ],
  },
  {
    icon: ClipboardCheck,
    title: "Strategi, Izin & Laporan",
    items: [
      "AI Advisor merangkum kelebihan, risiko, dan strategi berdasarkan hasil hitungan Anda",
      "Checklist izin usaha sesuai jenis usaha (NIB OSS-RBA, Halal, dll.) dengan progres tersimpan",
      "Unduh laporan rencana bisnis dalam format PDF siap cetak",
      "Riwayat laporan di dashboard & tautan laporan untuk dibagikan",
    ],
  },
] as const;

const FAQS = [
  {
    q: "Apa itu Ngebisnisyuk?",
    a: "Ngebisnisyuk! adalah platform perencanaan bisnis berbasis lokasi untuk calon pelaku UMKM di Indonesia. Kami membantu Anda menilai peluang sebuah lokasi, menghitung modal dan balik modal, menyusun strategi dengan AI, hingga menyiapkan izin usaha—semua dalam satu laporan rencana bisnis. Prinsip kami sederhana: cek persaingan dan potensi lokasi sebelum membuka usaha.",
  },
  {
    q: "Apa saja fitur yang dimiliki Ngebisnisyuk?",
    a: "Ada lima pilar utama: (1) pemetaan potensi lokasi & kompetitor dalam radius 0,5–2 km, (2) skor peluang 0–100 untuk 8 jenis usaha, (3) simulasi modal & balik modal (BEP), (4) AI Business Advisor beserta checklist izin usaha, dan (5) laporan rencana bisnis yang bisa disimpan, dibagikan, dan diunduh sebagai PDF.",
  },
  {
    q: "Siapa saja yang dapat menggunakan produk ini?",
    a: "Cocok untuk calon pelaku UMKM dan founder yang ingin membuka usaha baru, mahasiswa atau lulusan yang merintis bisnis pertama, pelaku usaha yang ingin pindah atau mengekspansi lokasi, serta siapa pun yang ingin mengambil keputusan buka usaha berbasis data—mulai dari kuliner, kafe, minimarket, laundry, fotokopi, apotek, barbershop, hingga bengkel motor.",
  },
  {
    q: "Bagaimana Ngebisnisyuk dapat membantu ide saya?",
    a: "Angka dihitung dengan rumus yang jelas, dan AI hanya menjelaskan. Anda memilih jenis usaha dan titik lokasi, lalu sistem menghitung potensi permintaan dan persaingan di sekitarnya, memberi skor peluang, serta merekomendasikan usaha yang paling cocok. Simulasi BEP membantu Anda melihat modal, harga jual, dan perkiraan waktu balik modal, sementara AI Advisor dan checklist izin menyiapkan langkah berikutnya—sehingga ide bisnis Anda punya dasar yang terukur, bukan sekadar tebakan.",
  },
  {
    q: "Bagaimana saya memulai menggunakan Ngebisnisyuk?",
    a: "Pertama, buat akun gratis lalu masuk ke dashboard. Pilih jenis usaha yang ingin dijalankan, tentukan lokasi lewat pencarian alamat atau peta dan pilih radius 0,5 / 1 / 2 km, kemudian klik “Analisis Lokasi”. Dalam hitungan detik Anda akan melihat skor peluang, peta kompetitor, simulasi BEP, AI Advisor, dan checklist izin yang bisa disimpan serta diunduh sebagai PDF.",
  },
] as const;

export function LandingClient() {
  const { data: session } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
  });

  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const isAuthenticated = session?.status === "authenticated";

  return (
    <main className="w-full bg-[#171721] text-[#EDEDF3]">
      {/* Full-Bleed Mercury Atmospheric Blurred Hero */}
      <section className="relative flex min-h-[calc(100vh-72px)] w-full flex-col justify-between overflow-hidden bg-[#171721] px-4 pb-8 pt-12 text-white sm:px-6 lg:px-8">
        {/* Background Editorial Image with Soft Blur */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 scale-105 bg-cover bg-center blur-[3.5px]"
          style={{
            backgroundImage: "url('/images/hero-umkm-twilight.svg')",
          }}
        />
        {/* Layered Mercury Twilight Scrim fading smoothly into #171721 below */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#171721]/65 via-[#1E1E2A]/45 to-[#171721]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(82,102,235,0.16)_0%,rgba(23,23,33,0)_65%)]"
        />

        {/* Centered Editorial Hero Copy & Dual Pill CTAs */}
        <div className="relative z-10 mx-auto my-auto flex max-w-3xl flex-col items-center py-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-[#F4F5F9] backdrop-blur-[20px]">
            <Sparkles className="h-3.5 w-3.5 text-[#9CB4E8]" aria-hidden="true" />
            <span>Siap Membantu Bisnis Impianmu</span>
          </div>

          <h1 className="mt-6 text-[clamp(36px,5.2vw,68px)] font-medium leading-[1.08] tracking-[-0.02em] text-[#F4F5F9]">
            Bangun bisnis Anda <span className="text-[#9CB4E8]">dengan langkah pasti.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-[1.6] text-[#EDEDF3]/85 sm:text-lg">
            Mulai dari memilih lokasi potensial, menghitung modal dan balik modal, menyusun strategi
            AI, hingga menyiapkan izin usaha—semua dalam satu rencana bisnis berbasis data.
          </p>

          {/* Dual Mercury Pill CTAs */}
          <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-7 text-sm font-medium shadow-lg shadow-[#5266EB]/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9CB4E8] sm:w-auto"
              >
                <span>Buka Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/daftar"
                  className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-7 text-sm font-medium shadow-lg shadow-[#5266EB]/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9CB4E8] sm:w-auto"
                >
                  <span>Buat Akun Gratis</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/masuk"
                  className="mercury-btn-frosted inline-flex h-12 w-full items-center justify-center rounded-4xl px-7 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9CB4E8] sm:w-auto"
                >
                  Masuk
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Seamless Dark Mercury Neutral Canvas (#171721 -> #1E1E2A -> #272735) */}
      <div className="mx-auto w-full max-w-[1360px] px-4 pb-20 sm:px-6 lg:px-8">
        {/* Section 1: 5 Core Features Grid */}
        <section id="fitur" className="scroll-mt-24 py-14 lg:py-20">
          <div className="max-w-2xl">
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#9CB4E8]">
              5 Pilar Membangun Bisnis
            </span>
            <h2 className="mt-2 text-2xl font-medium text-[#F4F5F9] sm:text-3xl">
              Semua yang Anda butuhkan untuk menyiapkan bisnis dari nol
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="mercury-card mercury-card-hover flex flex-col justify-between rounded-2xl p-5 sm:p-6"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5266EB]/20 text-[#9CB4E8]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs text-[#C3C3CC]">0{idx + 1}</span>
                    </div>
                    <h3 className="mt-4 text-base font-medium text-[#F4F5F9]">{feat.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#C3C3CC]">{feat.desc}</p>
                  </div>
                </div>
              );
            })}

            <div className="flex flex-col justify-between rounded-2xl border border-[#9CB4E8]/25 bg-[#5266EB]/15 p-5 sm:p-6">
              <div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5266EB] text-white">
                  <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-medium text-[#F4F5F9]">Alur Cepat 3 Langkah</h3>
                <ol className="mt-2 space-y-1.5 text-sm text-[#EDEDF3]">
                  <li>1. Pilih jenis usaha & titik lokasi di peta</li>
                  <li>2. Tinjau skor, grafik & simulasi BEP</li>
                  <li>3. Tanya AI Advisor & unduh laporan PDF</li>
                </ol>
              </div>
              <Link
                href={isAuthenticated ? "/dashboard" : "/daftar"}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#9CB4E8] hover:text-white"
              >
                <span>{isAuthenticated ? "Lanjut ke Dashboard" : "Coba Sekarang"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Section 3: Isi Laporan — rincian fitur per tahap perencanaan */}
        <section id="isi-laporan" className="scroll-mt-24 pt-4">
          <div className="mercury-inverted-card rounded-3xl p-6 sm:p-10">
            <div className="max-w-2xl">
              <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#9CB4E8]">
                Isi Laporan Rencana Bisnis
              </span>
              <h2 className="mt-2 text-2xl font-medium text-[#F4F5F9] sm:text-3xl">
                Semua yang Anda dapat dalam satu laporan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#C3C3CC]">
                Setiap analisis menghasilkan laporan lengkap—dari kondisi lokasi, hitungan modal,
                sampai strategi dan izin usaha—yang bisa Anda simpan, bagikan, dan unduh kapan saja.
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
              {REPORT_FEATURE_GROUPS.map((group) => {
                const Icon = group.icon;
                return (
                  <div
                    key={group.title}
                    className="rounded-2xl border border-white/10 bg-[#272735]/70 p-5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5266EB]/20 text-[#9CB4E8]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="text-sm font-medium text-[#F4F5F9]">{group.title}</h3>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-sm text-[#EDEDF3]">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#77C599]"
                            aria-hidden="true"
                          />
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 4: FAQ */}
        <section id="faq" className="scroll-mt-24 mt-16 border-t border-white/10 pt-14 lg:pt-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="max-w-2xl">
                <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#9CB4E8]">
                  Pertanyaan Umum
                </span>
                <h2 className="mt-2 text-2xl font-medium text-[#F4F5F9] sm:text-3xl">
                  Hal yang sering ditanyakan
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#C3C3CC]">
                  Jawaban singkat seputar Ngebisnisyuk! dan cara memulainya.
                </p>
              </div>

              <div className="mt-8 space-y-3">
                {FAQS.map((faq, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={faq.q} className="mercury-card rounded-2xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : idx)}
                        aria-expanded={open}
                        aria-controls={`faq-panel-${idx}`}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9CB4E8]"
                      >
                        <span className="text-sm font-medium text-[#F4F5F9] sm:text-base">
                          {faq.q}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-5 w-5 shrink-0 text-[#9CB4E8] transition-transform duration-300",
                            open && "rotate-180",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      <div
                        id={`faq-panel-${idx}`}
                        role="region"
                        className={cn(
                          "grid transition-all duration-300 ease-out",
                          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                        )}
                      >
                        <div className="overflow-hidden">
                          <p className="px-5 pb-5 text-sm leading-relaxed text-[#C3C3CC]">
                            {faq.a}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-24">
                <LocationScoutDiorama />
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mt-16 text-center">
          <h2 className="text-2xl font-medium text-[#F4F5F9] sm:text-3xl">
            Siap mulai membangun bisnis impianmu?
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#C3C3CC]">
            Buat akun dalam hitungan detik untuk merencanakan lokasi, modal, strategi, dan legalitas
            bisnis Anda dalam satu laporan terpadu.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={isAuthenticated ? "/dashboard" : "/daftar"}
              className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-7 text-sm font-medium sm:w-auto"
            >
              <span>{isAuthenticated ? "Buka Dashboard" : "Buat Akun Gratis"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {!isAuthenticated && (
              <Link
                href="/masuk"
                className="mercury-btn-frosted inline-flex h-12 w-full items-center justify-center rounded-4xl px-6 text-sm font-medium sm:w-auto"
              >
                Sudah punya akun? Masuk
              </Link>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
