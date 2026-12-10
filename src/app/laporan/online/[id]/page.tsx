import { Loader2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Navbar } from "@/components/layout/Navbar";
import { OnlineReportShare } from "@/components/online/OnlineReportShare";

export const metadata: Metadata = {
  title: "Laporan Usaha Online — Ngebisnisyuk!",
  description:
    "Laporan analisis peluang usaha online: skor, harga pasar, margin, BEP, AI, dan izin.",
};

async function OnlineReportContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AuthGuard>
      <OnlineReportShare id={id} />
    </AuthGuard>
  );
}

export default function OnlineReportPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <Navbar variant="report" />
      <div className="flex-1">
        <Suspense
          fallback={
            <main className="mx-auto flex min-h-[60vh] max-w-[1360px] flex-col items-center justify-center gap-3 px-4 text-sm text-muted">
              <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
              <span>Memuat laporan online...</span>
            </main>
          }
        >
          <OnlineReportContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}
