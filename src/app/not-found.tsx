"use client";

import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { tx, useLocale } from "@/lib/client/locale";

export default function NotFound() {
  const { locale } = useLocale();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <header className="mercury-frosted sticky top-0 z-40 w-full border-b border-line/10">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center px-3 sm:px-6 lg:px-8">
          <Link
            prefetch={false}
            href="/"
            aria-label="Ngebisnisyuk!"
            className="flex min-h-11 items-center rounded-xl text-[17px] font-medium tracking-tight text-strong focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
          >
            Ngebisnisyuk!
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mercury-card w-full rounded-3xl p-8 sm:p-10">
          <span className="inline-block rounded-full bg-accent/20 px-3 py-1 font-mono text-xs font-medium text-accent-soft">
            404
          </span>
          <h1 className="mt-4 text-2xl font-medium text-strong sm:text-3xl">
            {tx(locale, "Halaman tidak ditemukan", "Page not found")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {tx(
              locale,
              "Tautan yang Anda buka mungkin sudah dipindahkan atau tidak tersedia. Kembali ke beranda atau mulai analisis bisnis baru di dashboard.",
              "The link you opened may have been moved or is unavailable. Return home or start a new business analysis in the dashboard.",
            )}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="mercury-btn-frosted inline-flex h-10 w-full items-center justify-center rounded-4xl px-5 text-sm font-medium sm:w-auto"
            >
              {tx(locale, "Kembali ke Beranda", "Back to Home")}
            </Link>
            <Link
              href="/dashboard"
              className="mercury-btn-primary inline-flex h-10 w-full items-center justify-center rounded-4xl px-5 text-sm font-medium sm:w-auto"
            >
              {tx(locale, "Buka Dashboard", "Open Dashboard")}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
