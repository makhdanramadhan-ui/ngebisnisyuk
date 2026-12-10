import { Loader2 } from "lucide-react";
import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function DashboardPage() {
  return (
    <div className="app-backdrop flex min-h-screen flex-col text-body">
      <Navbar variant="dashboard" />
      <div className="flex-1">
        <AuthGuard>
          <Suspense
            fallback={
              <main className="mx-auto flex min-h-[60vh] max-w-[1360px] flex-col items-center justify-center gap-3 px-4 text-sm text-muted">
                <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
                <span>Memuat workspace...</span>
              </main>
            }
          >
            <DashboardClient />
          </Suspense>
        </AuthGuard>
      </div>
      <Footer />
    </div>
  );
}
