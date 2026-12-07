"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  MapPin,
  Sparkles,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { fetchCurrentSession } from "@/lib/auth/client";
import { ALLOWED_RADII_KM, BUSINESS_CATEGORIES, CATEGORY_META } from "@/lib/client/constants";
import { cn } from "@/lib/client/format";
import type { BusinessCategory } from "@/lib/scoring/types";

const HeroRadiusDiorama = dynamic(
  () => import("@/components/three/HeroRadiusDiorama").then((mod) => mod.HeroRadiusDiorama),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[290px] w-full items-center justify-center rounded-3xl border border-white/10 bg-[#1E1E2A] text-sm text-[#C3C3CC]">
        Menyiapkan pratinjau 3D...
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

export function LandingClient() {
  const [previewCategory, setPreviewCategory] = useState<BusinessCategory>("kafe");
  const [previewRadius, setPreviewRadius] = useState<0.5 | 1 | 2>(1);

  const { data: session } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
  });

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
            Bangun bisnis Anda{" "}
            <span className="font-serif italic font-normal text-[#9CB4E8]">
              dengan langkah pasti.
            </span>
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
        {/* Section 1: Interactive 3D Radius Diorama Preview */}
        <section
          id="diorama"
          className="scroll-mt-24 grid grid-cols-1 items-center gap-8 py-14 lg:grid-cols-12 lg:gap-12 lg:py-20"
        >
          <div className="lg:col-span-5">
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#9CB4E8]">
              Pratinjau Rencana Lokasi
            </span>
            <h2 className="mt-2 text-2xl font-medium leading-snug text-[#F4F5F9] sm:text-3xl">
              Rancang fondasi bisnis untuk 8 sektor UMKM
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#C3C3CC]">
              Pilih jenis usaha yang ingin Anda bangun dan atur jangkauan area (0,5 km, 1 km, atau 2
              km) untuk melihat potensi pasar dan lingkungan di sekitar calon tempat usaha Anda.
            </p>

            <div className="mt-5 space-y-2.5 text-sm text-[#EDEDF3]">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#77C599]" aria-hidden="true" />
                <span>Menghitung potensi permintaan & lingkungan sekitar secara objektif</span>
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#77C599]" aria-hidden="true" />
                <span>Mendukung penyesuaian kondisi lapangan secara manual agar makin akurat</span>
              </p>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <HeroRadiusDiorama category={previewCategory} radiusKm={previewRadius} />

            <div className="mercury-card rounded-2xl p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#C3C3CC]">
                  Coba ganti kategori & radius:
                </span>
                <div className="flex items-center gap-1.5">
                  {ALLOWED_RADII_KM.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setPreviewRadius(r)}
                      className={cn(
                        "h-7 rounded-full px-2.5 text-[11px] font-medium tabular-nums transition-colors",
                        previewRadius === r
                          ? "bg-[#5266EB] text-white"
                          : "bg-white/8 text-[#C3C3CC] hover:bg-white/14 hover:text-white",
                      )}
                    >
                      {r} km
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {BUSINESS_CATEGORIES.map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const active = previewCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPreviewCategory(cat)}
                      className={cn(
                        "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors",
                        active
                          ? "border-[#9CB4E8]/60 bg-[#5266EB]/25 text-[#F4F5F9]"
                          : "border-white/10 bg-[#272735] text-[#C3C3CC] hover:bg-[#2F2F40] hover:text-[#F4F5F9]",
                      )}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>{meta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: 5 Core Features Grid */}
        <section id="fitur" className="scroll-mt-24 border-t border-white/10 py-14 lg:py-20">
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
