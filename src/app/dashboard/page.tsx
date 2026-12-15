"use client";

import { Loader2 } from "lucide-react";
import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { tx, useLocale } from "@/lib/client/locale";

export default function DashboardPage() {
  const { locale } = useLocale();
  return (
    <div className="dashboard-blue planning-canvas relative flex min-h-screen flex-col overflow-x-clip text-body">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -left-48 -top-56 h-[760px] w-[760px] rounded-full blur-[115px]"
          style={{
            background: "radial-gradient(circle, var(--dashboard-glow-1) 0%, transparent 68%)",
          }}
        />
        <div
          className="absolute -right-36 -top-64 h-[580px] w-[860px] rounded-full blur-[120px]"
          style={{
            background: "radial-gradient(circle, var(--dashboard-glow-2) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-72 right-[-10%] h-[720px] w-[720px] rounded-full blur-[120px]"
          style={{
            background: "radial-gradient(circle, var(--dashboard-glow-3) 0%, transparent 70%)",
          }}
        />
      </div>

      <Navbar variant="dashboard" />
      <div className="relative flex-1">
        <AuthGuard>
          <Suspense
            fallback={
              <main className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col items-center justify-center gap-3 px-4 text-sm text-muted">
                <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
                <span>{tx(locale, "Memuat workspace...", "Loading workspace...")}</span>
              </main>
            }
          >
            <DashboardClient />
          </Suspense>
        </AuthGuard>
      </div>
      <div className="relative">
        <Footer />
      </div>
    </div>
  );
}
