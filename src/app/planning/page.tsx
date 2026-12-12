import type { Metadata } from "next";
import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Navbar } from "@/components/layout/Navbar";
import { PlanningGateway } from "@/components/planning/PlanningGateway";

export const metadata: Metadata = {
  title: "Rencana Bisnis Baru | Ngebisnisyuk!",
  description:
    "Pilih jalur perencanaan bisnis offline (lokasi dan peta) atau online (niche dan marketplace).",
};

function PlanningFooter() {
  return (
    <footer className="bg-canvas">
      <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-2 px-4 pb-8 pt-5 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 lg:pb-10 lg:pt-0">
        <p>Data peta © OpenStreetMap · Analisis berjalan lokal di browser</p>
        <div className="flex items-center gap-5">
          <Link href="/#faq" className="transition-colors hover:text-strong">
            Panduan
          </Link>
          <Link href="/privasi" className="transition-colors hover:text-strong">
            Privasi
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default function PlanningPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <Navbar variant="planning" />
      <div className="flex flex-1 flex-col">
        <AuthGuard>
          <PlanningGateway />
        </AuthGuard>
      </div>
      <PlanningFooter />
    </div>
  );
}
