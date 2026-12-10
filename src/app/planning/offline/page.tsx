import { ArrowLeft } from "lucide-react";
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
          <main className="mx-auto w-full max-w-[1360px] px-4 pb-20 pt-7 sm:px-6 lg:px-8">
            <Link
              href="/planning"
              className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
            >
              <ArrowLeft className="h-4 w-4 text-muted" aria-hidden="true" />
              <span>Ganti Mode</span>
            </Link>

            <section className="pb-6 pt-5">
              <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
                Bisnis Offline · Lokasi Fisik
              </span>
              <h1 className="mt-1 text-2xl font-[480] text-strong sm:text-3xl">
                Rancang Usaha Offline Anda
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-muted">
                Pilih jenis usaha dan calon lokasi di Indonesia untuk menyusun skor peluang,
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
