"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAuthSession } from "@/lib/client/authSession";
import { cx } from "@/lib/client/cx";
import { tx, useLocale } from "@/lib/client/locale";
import { FeatureShowcase } from "./FeatureShowcase";
import { HeroLaptopZoom } from "./HeroLaptopZoom";
import { ModeShowcase } from "./ModeShowcase";
import { TestimonialsSection } from "./TestimonialsSection";
import { WarungTransactionScene } from "./WarungTransactionScene";

export function LandingClient() {
  const { locale } = useLocale();
  const session = useAuthSession();

  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const isAuthenticated = session?.status === "authenticated";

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
          <ModeShowcase />
        </section>

        {/* Section 3: Testimonials ("Apa kata mereka") */}
        <TestimonialsSection />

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
                          className={cx(
                            "h-5 w-5 shrink-0 text-accent-soft transition-transform duration-300",
                            open && "rotate-180",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      <div
                        id={`faq-panel-${idx}`}
                        role="region"
                        className={cx(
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
              prefetch={false}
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
                prefetch={false}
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
