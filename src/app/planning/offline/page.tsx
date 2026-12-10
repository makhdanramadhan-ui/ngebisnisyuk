import { ArrowLeft, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { OfflinePlanner } from "@/components/planning/OfflinePlanner";

export const metadata: Metadata = {
  title: "Rencana Usaha Offline — Ngebisnisyuk!",
  description: "Analisis lokasi fisik, radius peta, dan persaingan UMKM di Indonesia.",
};

export default function PlanningOfflinePage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <Navbar variant="planning" />
      <div className="flex-1">
        <AuthGuard>
          <main className="mx-auto w-full max-w-[1360px] px-4 pb-20 pt-8 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href="/planning"
                className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
              >
                <ArrowLeft className="h-4 w-4 text-muted" aria-hidden="true" />
                <span>Semua Mode</span>
              </Link>

              <Link
                href="/planning/online"
                className="inline-flex h-9 items-center gap-1.5 rounded-4xl border border-line/12 bg-surface px-3.5 text-xs font-medium text-muted transition-colors hover:border-info/40 hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-info" aria-hidden="true" />
                <span>Pindah ke Bisnis Online</span>
              </Link>
            </div>

            <section className="pb-6 pt-6">
              <h1 className="text-balance text-2xl font-[480] tracking-[-0.015em] text-strong sm:text-3xl">
                Rancang Usaha Offline Anda
              </h1>
              <p className="mt-1.5 max-w-[64ch] text-sm leading-relaxed text-muted">
                Pilih kategori usaha dan titik lokasi di Indonesia untuk menyusun skor peluang,
                simulasi balik modal, strategi AI, dan panduan izin usaha.
              </p>
            </section>

            <OfflinePlanner />
          </main>
        </AuthGuard>
      </div>
      <Footer />
    </div>
  );
}
