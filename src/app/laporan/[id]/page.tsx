import { Loader2 } from "lucide-react";
import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { ReportDashboardClient } from "@/components/report/ReportDashboardClient";
import { ReportPreloader } from "@/components/report/ReportPreloader";

async function ReportContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      <ReportPreloader reportId={id} />
      <AuthGuard>
        <ReportDashboardClient reportId={id} />
      </AuthGuard>
    </>
  );
}

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="app-backdrop flex min-h-screen flex-col text-body">
      <Navbar variant="report" />
      <div className="flex-1">
        <Suspense
          fallback={
            <main className="mx-auto flex min-h-[60vh] max-w-[1360px] flex-col items-center justify-center gap-3 px-4 text-sm text-faint">
              <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
              <span>Memuat halaman laporan...</span>
            </main>
          }
        >
          <ReportContent params={params} />
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}
