import { AuthGuard } from "@/components/auth/AuthGuard";
import { HomeClient } from "@/components/home/HomeClient";
import { Navbar } from "@/components/layout/Navbar";

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#171721] text-[#EDEDF3]">
      <Navbar variant="dashboard" />
      <div className="flex-1">
        <AuthGuard>
          <HomeClient />
        </AuthGuard>
      </div>
      <footer className="border-t border-white/10 bg-[#171721] py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-4 text-xs text-[#C3C3CC] sm:flex-row sm:px-6 lg:px-8">
          <p>
            <strong className="font-medium text-[#F4F5F9]">Ngebisnisyuk!</strong> — Siap Membantu
            Bisnis Impianmu.
          </p>
          <p>Data peta & POI: OpenStreetMap · Rumus skor & BEP deterministik</p>
        </div>
      </footer>
    </div>
  );
}
