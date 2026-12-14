import { Ban, Loader2, SearchX } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { PublicShareView } from "@/components/share/PublicShareView";
import { getPublicShareByToken } from "@/lib/supabase/shares";

async function PublicShareContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let outcome: Awaited<ReturnType<typeof getPublicShareByToken>>;

  try {
    outcome = await getPublicShareByToken(token);
  } catch {
    outcome = { status: "not_found" };
  }

  if (outcome.status === "ok") {
    return <PublicShareView share={outcome.share} />;
  }

  return (
    <main className="mx-auto w-full max-w-[720px] px-4 pb-20 pt-16 sm:px-6">
      <div className="mercury-card mx-auto rounded-3xl p-8 text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
          {outcome.status === "revoked" ? (
            <Ban className="h-6 w-6" aria-hidden="true" />
          ) : (
            <SearchX className="h-6 w-6" aria-hidden="true" />
          )}
        </span>
        <h1 className="mt-5 text-2xl font-[480] text-strong">
          {outcome.status === "revoked"
            ? "Tautan berbagi telah dicabut"
            : "Tautan berbagi tidak ditemukan"}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
          {outcome.status === "revoked"
            ? "Pemilik laporan telah menonaktifkan tautan publik ini."
            : "Tautan mungkin salah ketik atau sudah tidak tersedia."}
        </p>
        <Link
          href="/"
          className="mercury-btn-primary mt-6 inline-flex h-10 items-center rounded-4xl px-5 text-sm font-medium"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}

export default function PublicSharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="app-backdrop flex min-h-screen flex-col text-body">
      <Navbar variant="report" />
      <div className="flex-1">
        <Suspense
          fallback={
            <main className="mx-auto flex min-h-[60vh] max-w-[1100px] flex-col items-center justify-center gap-3 px-4 text-sm text-faint">
              <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
              <span>Memuat tautan berbagi...</span>
            </main>
          }
        >
          <PublicShareContent params={params} />
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}
