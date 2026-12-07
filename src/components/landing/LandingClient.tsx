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
      <div className="flex h-[290px] w-full items-center justify-center rounded-3xl border border-[#70739338] bg-[#F4F5F9] text-sm text-[#535461]">
        Menyiapkan pratinjau 3D...
      </div>
    ),
  },
);

const FEATURES = [
  {
    icon: MapPin,
    title: "Peta Persaingan & Kompetitor Manual",
    desc: "Visualisasikan sebaran kompetitor 8 kategori dan sumber permintaan di radius 0,5–2 km, plus tambah warung lokal manual.",
  },
  {
    icon: BarChart3,
    title: "Skor Peluang 0–100 & Rekomendasi",
    desc: "Rumus deterministik menghitung kepadatan, porsi pasar, dan 6 faktor permintaan (kampus, sekolah, kantor, permukiman, faskes, transportasi).",
  },
  {
    icon: Calculator,
    title: "Simulasi Modal & Balik Modal (BEP)",
    desc: "Hitung omzet bulanan, laba bersih, titik impas unit, dan estimasi bulan balik modal dari target penjualan Anda sendiri.",
  },
  {
    icon: Sparkles,
    title: "AI Business Advisor + Checklist Izin",
    desc: "Strategi bisnis berbasis data hitungan (tanpa mengarang angka) dilengkapi daftar izin resmi OSS-RBA, Halal, dan instansi terkait.",
  },
  {
    icon: FileText,
    title: "Laporan Siap Bagikan & Ekspor PDF",
    desc: "Simpan riwayat analisis di akun Anda, bagikan tautan laporan, dan unduh dokumen PDF ringkas siap cetak untuk diskusi modal.",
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
    <main className="mx-auto w-full max-w-[1360px] px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pt-14">
      {/* Hero Section */}
      <section className="grid grid-cols-1 items-center gap-10 pb-16 lg:grid-cols-12 lg:gap-12 lg:pb-24">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#5266EB1A] px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#5266EB]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Riset Lokasi Pra-Pembukaan UMKM Indonesia</span>
          </div>

          <h1 className="mt-5 text-[clamp(32px,4.5vw,56px)] font-[480] leading-[1.1] tracking-[-0.02em] text-[#1E1E2A]">
            Cek persaingan{" "}
            <span className="font-serif italic font-normal text-[#5266EB]">
              sebelum buka usaha.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-base leading-[1.55] text-[#535461]">
            Jangan memilih lokasi ruko atau kios hanya berdasarkan firasat. Ngebisnisyuk! membantu
            calon pelaku UMKM mengukur kepadatan kompetitor, skor peluang 0–100, simulasi balik
            modal, hingga checklist izin awal dalam satu laporan objektif.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium sm:w-auto"
              >
                <span>Buka Dashboard Analisis</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/daftar"
                  className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium sm:w-auto"
                >
                  <span>Mulai Gratis</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/masuk"
                  className="mercury-btn-frosted inline-flex h-12 w-full items-center justify-center rounded-4xl px-6 text-sm font-medium text-[#272735] sm:w-auto"
                >
                  Masuk ke Akun
                </Link>
              </>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#535461] sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#188554]" aria-hidden="true" />
              Angka dihitung rumus, AI hanya menjelaskan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#188554]" aria-hidden="true" />8 kategori UMKM
              Indonesia
            </span>
          </div>
        </div>

        {/* Interactive 3D Radius Diorama with Category & Radius Preview Switcher */}
        <div className="space-y-3 lg:col-span-6">
          <HeroRadiusDiorama category={previewCategory} radiusKm={previewRadius} />

          <div className="mercury-card rounded-2xl p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#535461]">
                Coba pratinjau kategori & radius:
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
                        : "bg-[#F4F5F9] text-[#535461] hover:bg-[#EDEDF3]",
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
                        ? "border-[#5266EB] bg-[#5266EB1A] text-[#1E1E2A]"
                        : "border-[#70739324] bg-white text-[#535461] hover:bg-[#F4F5F9]",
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

      {/* 5 Core Features Grid */}
      <section id="fitur" className="scroll-mt-24 border-t border-[#70739324] py-14 lg:py-20">
        <div className="max-w-2xl">
          <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#5266EB]">
            5 Fitur Utama Pra-Pembukaan
          </span>
          <h2 className="mt-2 text-2xl font-[480] text-[#1E1E2A] sm:text-3xl">
            Semua yang perlu Anda cek sebelum menandatangani sewa tempat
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
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5266EB1A] text-[#5266EB]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs text-[#535461]">0{idx + 1}</span>
                  </div>
                  <h3 className="mt-4 text-base font-medium text-[#1E1E2A]">{feat.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#535461]">{feat.desc}</p>
                </div>
              </div>
            );
          })}

          {/* 6th slot: Quick Checklist / How it works highlight */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#5266EB33] bg-[#5266EB0D] p-5 sm:p-6">
            <div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5266EB] text-white">
                <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-medium text-[#1E1E2A]">
                Alur Cepat 3 Langkah
              </h3>
              <ol className="mt-2 space-y-1.5 text-sm text-[#272735]">
                <li>1. Pilih jenis usaha & titik lokasi di peta</li>
                <li>2. Tinjau skor, grafik & simulasi BEP</li>
                <li>3. Tanya AI Advisor & unduh laporan PDF</li>
              </ol>
            </div>
            <Link
              href={isAuthenticated ? "/dashboard" : "/daftar"}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#5266EB] hover:text-[#4354C8]"
            >
              <span>{isAuthenticated ? "Lanjut ke Dashboard" : "Coba Sekarang"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Positioning Inverted Navy Card: Sebelum Buka vs Sesudah Buka */}
      <section id="posisi" className="scroll-mt-24 pt-4">
        <div className="mercury-inverted-card rounded-3xl p-6 sm:p-10">
          <div className="max-w-2xl">
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#9CB4E8]">
              Posisi Ekosistem UMKM
            </span>
            <h2 className="mt-2 text-2xl font-[480] text-[#F4F5F9] sm:text-3xl">
              Melengkapi tahap sebelum bisnis berjalan
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#C3C3CC]">
              Platform operasional seperti Mekari membantu bisnis yang sudah buka. Ngebisnisyuk!
              hadir satu langkah sebelumnya agar modal awal Anda tidak terbuang di lokasi yang
              keliru.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#9CB4E8]/35 bg-[#5266EB]/15 p-5">
              <span className="inline-block rounded-full bg-[#5266EB] px-3 py-0.5 text-xs font-medium text-white">
                Sebelum Buka · Ngebisnisyuk!
              </span>
              <ul className="mt-3.5 space-y-2 text-sm text-[#EDEDF3]">
                <li>• Cek kepadatan kompetitor & sumber permintaan sekitar</li>
                <li>• Hitung skor peluang objektif 0–100 per kategori</li>
                <li>• Simulasi modal awal, titik impas & lama balik modal</li>
                <li>• Checklist izin usaha awal (NIB OSS-RBA, Halal, dll.)</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <span className="inline-block rounded-full bg-white/10 px-3 py-0.5 text-xs font-medium text-[#C3C3CC]">
                Sesudah Buka · Ekosistem Operasional (mis. Mekari)
              </span>
              <ul className="mt-3.5 space-y-2 text-sm text-[#C3C3CC]">
                <li>• Pembukuan akuntansi harian & pelaporan pajak rutin</li>
                <li>• Manajemen absensi, penggajian, dan HR karyawan</li>
                <li>• Aplikasi kasir (POS) dan transaksi penjualan harian</li>
                <li>• CRM dan layanan pelanggan omnichannel</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mt-14 text-center">
        <h2 className="text-2xl font-[480] text-[#1E1E2A] sm:text-3xl">
          Siap uji lokasi usaha pertama Anda?
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#535461]">
          Buat akun dalam hitungan detik untuk mulai menganalisis lokasi, menyimpan riwayat
          laporan, dan mengunduh ringkasan PDF.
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
              className="mercury-btn-frosted inline-flex h-12 w-full items-center justify-center rounded-4xl px-6 text-sm font-medium text-[#272735] sm:w-auto"
            >
              Sudah punya akun? Masuk
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
