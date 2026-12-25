"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Lock } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { fetchCurrentSession } from "@/lib/auth/client";
import { tx, useLocale } from "@/lib/client/locale";

type AuthGuardProps = {
  children: ReactNode;
  loadingFallback?: ReactNode;
};

export function AuthGuard({ children, loadingFallback }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale } = useLocale();

  const { data, isLoading } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
  });

  useEffect(() => {
    if (data?.status === "unauthenticated") {
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/masuk?next=${next}`);
    }
  }, [data, pathname, router]);

  useEffect(() => {
    function reloadRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", reloadRestoredPage);
    return () => window.removeEventListener("pageshow", reloadRestoredPage);
  }, []);

  if (isLoading) {
    return loadingFallback ?? (
      <main className="mx-auto flex min-h-[60vh] max-w-[1360px] flex-col items-center justify-center gap-3 px-4 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>{tx(locale, "Memeriksa sesi login...", "Checking login session...")}</span>
      </main>
    );
  }

  if (data?.status === "unauthenticated") {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-[520px] flex-col items-center justify-center px-4 text-center">
        <div className="mercury-card w-full rounded-3xl p-8">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-lg font-medium text-strong">
            {tx(locale, "Sesi login diperlukan", "Login required")}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {tx(locale, "Mengarahkan Anda ke halaman masuk...", "Redirecting you to the sign-in page...")}
          </p>
          <div className="mt-5">
            <Link
              href={`/masuk?next=${encodeURIComponent(pathname || "/dashboard")}`}
              className="mercury-btn-primary inline-flex h-10 items-center rounded-4xl px-5 text-sm font-medium"
            >
              {tx(locale, "Masuk Sekarang", "Sign In Now")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <>
      {data?.status === "unavailable" && (
        <div className="no-print border-b border-warning/25 bg-warning-strong/15 px-4 py-2.5 text-center text-xs text-warning">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {tx(
                locale,
                "Endpoint autentikasi /api/auth/* belum aktif di backend — menampilkan mode pratinjau antarmuka.",
                "Authentication endpoint /api/auth/* is not active on the backend — showing UI preview mode.",
              )}
            </span>
          </span>
        </div>
      )}
      {children}
    </>
  );
}
