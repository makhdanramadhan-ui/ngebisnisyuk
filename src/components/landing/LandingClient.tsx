"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  MapPin,
  ShoppingBag,
  Store,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fetchCurrentSession } from "@/lib/auth/client";
import { BUSINESS_CATEGORIES } from "@/lib/client/constants";
import { cn } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { FeatureShowcase } from "./FeatureShowcase";
import { HeroLaptopZoom } from "./HeroLaptopZoom";
import { WarungTransactionScene } from "./WarungTransactionScene";

export function LandingClient() {
  const { locale } = useLocale();
  const { data: session } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
  });

  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const isAuthenticated = session?.status === "authenticated";

  const reportFeatureGroups = [
    {
      icon: MapPin,
      title: tx(locale, "Analisis Lokasi & Kompetitor", "Location & Competitor Analysis"),
      items: [
        tx(
          locale,
          "Peta interaktif usaha sejenis di radius 0,5 / 1 / 2 km dari data OpenStreetMap",
          "Interactive map of nearby competitors within 0.5 / 1 / 2 km from OpenStreetMap",
        ),
        tx(
          locale,
          "Tambah kompetitor yang belum tercatat di peta secara manual",
          "Manually add competitors not yet recorded on the map",
        ),
        tx(
          locale,
          "Faktor permintaan sekitar: kampus, sekolah, kantor, permukiman, faskes & transportasi",
          "Local demand drivers: campuses, schools, offices, housing, clinics & transit",
        ),
        tx(
          locale,
          `Skor peluang & peringkat ${BUSINESS_CATEGORIES.length} jenis usaha lengkap dengan grafik perbandingan`,
          `Opportunity scores & rankings for ${BUSINESS_CATEGORIES.length} business categories with comparison charts`,
        ),
      ],
    },
    {
      icon: Calculator,
      title: tx(locale, "Simulasi Modal & Balik Modal", "Capital & Break-Even Simulation"),
      items: [
        tx(
          locale,
          "Hitung laba kotor per unit & laba bersih bulanan dari harga jual, HPP, dan biaya rutin",
          "Calculate gross unit margin & monthly net profit from selling price, COGS, and fixed costs",
        ),
        tx(
          locale,
          "Estimasi lama balik modal (BEP) dan jumlah penjualan impas per bulan",
          "Estimate payback period (BEP) and monthly break-even sales volume",
        ),
        tx(
          locale,
          "Simulasi pesimis/basis/optimis serta harga aman minimum, kompetitif, dan premium",
          "Pessimistic/base/optimistic scenarios plus min-safe, competitive, and premium pricing",
        ),
        tx(
          locale,
          "Analisis peluang lokasi offline dan margin bersih toko online",
          "Analyze offline location opportunity and online store net margins",
        ),
      ],
    },
    {
      icon: ClipboardCheck,
      title: tx(locale, "Strategi, Izin & Laporan", "Strategy, Permits & Reports"),
      items: [
        tx(
          locale,
          "AI Advisor merangkum kelebihan, risiko, strategi, & rencana aksi 30 hari dari data Anda",
          "AI Advisor summarizes strengths, risks, strategy, & a 30-day action plan from your data",
        ),
        tx(
          locale,
          "Checklist izin usaha sesuai jenis usaha (NIB OSS-RBA, Halal, dll.) dengan progres tersimpan",
          "Category-tailored business permit checklist (NIB OSS-RBA, Halal, etc.) with saved progress",
        ),
        tx(
          locale,
          "Unduh laporan PDF siap cetak dalam Bahasa Indonesia atau Inggris",
          "Download print-ready PDF reports in Indonesian or English",
        ),
        tx(
          locale,
          "Riwayat laporan per akun & tautan berbagi publik yang dapat dicabut kapan saja",
          "Account-scoped report history & revocable read-only public share links",
        ),
      ],
    },
  ];

  const faqs = [
    {
      q: tx(locale, "Apa itu Ngebisnisyuk?", "What is Ngebisnisyuk?"),
      a: tx(
        locale,
        "Ngebisnisyuk! adalah platform perencanaan bisnis untuk calon pelaku UMKM di Indonesia—baik usaha offline berbasis lokasi maupun usaha online di marketplace. Kami membantu Anda menilai peluang pasar, menghitung modal dan balik modal, menyusun strategi 30 hari dengan AI, hingga menyiapkan izin usaha dalam satu laporan terpadu.",
        "Ngebisnisyuk! is a business planning platform for Indonesian MSME founders—covering both location-based offline businesses and marketplace-based online businesses. We help you evaluate market opportunity, calculate capital and break-even, build a 30-day AI action plan, and prepare permits in one unified report.",
      ),
    },
    {
      q: tx(
        locale,
        "Siapa saja yang dapat menggunakan produk ini?",
        "Who is this platform built for?",
      ),
      a: tx(
        locale,
        "Cocok untuk calon pelaku UMKM dan founder yang ingin membuka usaha baru (offline maupun online), mahasiswa atau lulusan yang merintis bisnis pertama, pelaku usaha yang ingin pindah atau ekspansi lokasi, serta siapa pun yang ingin mengambil keputusan bisnis berbasis data.",
        "Ideal for aspiring MSME founders launching a new offline or online business, students or graduates starting their first venture, owners expanding or relocating, and anyone making data-backed business decisions.",
      ),
    },
    {
      q: tx(
        locale,
        "Bagaimana Ngebisnisyuk dapat membantu ide saya?",
        "How does Ngebisnisyuk help validate my idea?",
      ),
      a: tx(
        locale,
        "Angka dihitung dengan rumus deterministik yang jelas, dan AI hanya menjelaskan angka tersebut. Di mode offline, sistem menghitung permintaan sekitar vs kompetitor; di mode online, sistem menghitung margin bersih setelah potongan admin & iklan serta benchmark harga Shopee/Tokopedia.",
        "All numbers are computed with transparent deterministic formulas, and AI only explains those numbers. In offline mode, the engine scores local demand vs competitors; in online mode, it computes net margin after marketplace & ad fees against Shopee/Tokopedia price benchmarks.",
      ),
    },
    {
      q: tx(
        locale,
        "Bagaimana saya memulai menggunakan Ngebisnisyuk?",
        "How do I get started with Ngebisnisyuk?",
      ),
      a: tx(
        locale,
        "Pertama, buat akun gratis atau masuk ke halaman perencanaan.\n• Pilih Mode Offline (lokasi peta) atau Mode Online (marketplace).\n• Isi jenis usaha/niche, lokasi atau harga & biaya.\n• Klik “Mulai Analisis” untuk melihat skor, kompetitor, simulasi BEP, dan AI 30-day plan.\n• Simpan, bagikan tautan baca-saja, atau unduh laporan PDF.",
        "First, create a free account or open the planner.\n• Choose Offline Mode (map location) or Online Mode (marketplace).\n• Pick your category/niche, location or pricing & costs.\n• Click “Start Analysis” to view scores, competitors, BEP simulation, and the AI 30-day plan.\n• Save, share a read-only link, or download a PDF report.",
      ),
    },
  ];

  return (
    <main className="w-full bg-canvas text-body">
      <HeroLaptopZoom isAuthenticated={isAuthenticated} />

      <div className="mx-auto w-full max-w-[1360px] px-4 pb-20 sm:px-6 lg:px-8">
        {/* Section 1: 5 Core Features Grid */}
        <section id="fitur" className="scroll-mt-24 py-14 lg:py-20">
          <div className="max-w-2xl">
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
              {tx(locale, "5 Pilar Membangun Bisnis", "5 Pillars of Business Planning")}
            </span>
            <h2 className="mt-2 text-2xl font-medium text-strong sm:text-3xl">
              {tx(
                locale,
                "Semua yang Anda butuhkan untuk menyiapkan bisnis dari nol",
                "Everything you need to prepare your business from scratch",
              )}
            </h2>
          </div>

          <FeatureShowcase isAuthenticated={isAuthenticated} />

          {/* Dual Mode Introduction: Offline & Online */}
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="mercury-card rounded-3xl p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
                  <Store className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-accent-soft">
                    {tx(locale, "Mode Usaha Offline", "Offline Business Mode")}
                  </span>
                  <h3 className="text-lg font-medium text-strong">
                    {tx(
                      locale,
                      "Pemetaan Lokasi & Persaingan Fisik",
                      "Location Mapping & Local Competition",
                    )}
                  </h3>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {tx(
                  locale,
                  "Pilih titik di peta, atur radius 0,5–2 km, lalu evaluasi 32 kategori usaha dari data OpenStreetMap, dan cek daftar izin usaha.",
                  "Drop a pin on the map, set a 0.5–2 km radius, evaluate 32 business categories from OpenStreetMap data, and review required permits.",
                )}
              </p>
              <Link
                href="/planning/offline"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent-soft hover:text-strong"
              >
                <span>{tx(locale, "Rancang Usaha Offline", "Plan Offline Business")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mercury-card rounded-3xl p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-info/20 text-info">
                  <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-info">
                    {tx(locale, "Mode Usaha Online", "Online Business Mode")}
                  </span>
                  <h3 className="text-lg font-medium text-strong">
                    {tx(
                      locale,
                      "Riset Niche Marketplace & Margin Bersih",
                      "Marketplace Niche & Net Margin Analysis",
                    )}
                  </h3>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {tx(
                  locale,
                  "Uji ide produk Shopee & Tokopedia, hitung margin bersih setelah potongan admin, biaya packing, dan iklan, bandingkan harga pasar dengan sumber terverifikasi, serta simulasi BEP online.",
                  "Test Shopee & Tokopedia product ideas, compute net margin after platform fees, packing, and ads, benchmark against verified market prices, and run online BEP simulations.",
                )}
              </p>
              <Link
                href="/planning/online"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-info hover:text-strong"
              >
                <span>{tx(locale, "Rancang Usaha Online", "Plan Online Business")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Section 3: Report Contents */}
        <section id="isi-laporan" className="scroll-mt-24 pt-4">
          <div className="mercury-inverted-card rounded-3xl p-6 sm:p-10">
            <div className="max-w-2xl">
              <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
                {tx(locale, "Isi Laporan Rencana Bisnis", "Business Plan Report Contents")}
              </span>
              <h2 className="mt-2 text-2xl font-medium text-strong sm:text-3xl">
                {tx(
                  locale,
                  "Semua yang Anda dapat dalam satu laporan",
                  "Everything you get in one unified report",
                )}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {tx(
                  locale,
                  "Setiap analisis menghasilkan laporan lengkap—dari kondisi lokasi atau marketplace, hitungan modal, sampai strategi dan izin usaha—yang bisa Anda simpan, bagikan, dan unduh kapan saja.",
                  "Every analysis produces a complete report—from location or marketplace conditions, capital math, to strategy and permits—ready to save, share, and download anytime.",
                )}
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
              {reportFeatureGroups.map((group) => {
                const Icon = group.icon;
                return (
                  <div
                    key={group.title}
                    className="rounded-2xl border border-line/10 bg-raised/70 p-5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20 text-accent-soft">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="text-sm font-medium text-strong">{group.title}</h3>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-sm text-body">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-success"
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
        <section id="faq" className="scroll-mt-24 mt-16 border-t border-line/10 pt-14 lg:pt-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="max-w-2xl">
                <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
                  {tx(locale, "Pertanyaan Umum", "Common Questions")}
                </span>
                <h2 className="mt-2 text-2xl font-medium text-strong sm:text-3xl">
                  {tx(locale, "Pertanyaan yang Sering Diajukan", "Frequently Asked Questions")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {tx(
                    locale,
                    "Jawaban singkat seputar Ngebisnisyuk! dan cara memulainya.",
                    "Quick answers about Ngebisnisyuk! and how to get started.",
                  )}
                </p>
              </div>

              <div className="mt-8 space-y-3">
                {faqs.map((faq, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={faq.q} className="mercury-card rounded-2xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : idx)}
                        aria-expanded={open}
                        aria-controls={`faq-panel-${idx}`}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-line/5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-soft"
                      >
                        <span className="text-sm font-medium text-strong sm:text-base">
                          {faq.q}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-5 w-5 shrink-0 text-accent-soft transition-transform duration-300",
                            open && "rotate-180",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      <div
                        id={`faq-panel-${idx}`}
                        role="region"
                        className={cn(
                          "grid transition-[grid-template-rows] duration-300 ease-out-soft",
                          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                        )}
                      >
                        <div className="overflow-hidden">
                          <p className="px-5 pb-5 text-sm leading-relaxed whitespace-pre-line text-muted">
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
                <WarungTransactionScene />
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mt-16 text-center">
          <h2 className="text-2xl font-medium text-strong sm:text-3xl">
            {tx(
              locale,
              "Siap mulai membangun bisnis impianmu?",
              "Ready to start building your dream business?",
            )}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
            {tx(
              locale,
              "Buat akun dalam hitungan detik untuk merencanakan lokasi, marketplace, modal, strategi, dan legalitas bisnis Anda dalam satu laporan terpadu.",
              "Create an account in seconds to plan location, marketplace, capital, strategy, and business permits in one unified report.",
            )}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={isAuthenticated ? "/dashboard" : "/daftar"}
              className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-7 text-sm font-medium sm:w-auto"
            >
              <span>
                {isAuthenticated
                  ? tx(locale, "Buka Dashboard", "Open Dashboard")
                  : tx(locale, "Buat Akun Gratis", "Create Free Account")}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {!isAuthenticated && (
              <Link
                href="/masuk"
                className="mercury-btn-frosted inline-flex h-12 w-full items-center justify-center rounded-4xl px-6 text-sm font-medium sm:w-auto"
              >
                {tx(locale, "Sudah punya akun? Masuk", "Already have an account? Sign in")}
              </Link>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
