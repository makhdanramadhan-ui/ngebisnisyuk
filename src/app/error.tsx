"use client";

import Link from "next/link";
import { tx, useLocale } from "@/lib/client/locale";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useLocale();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-16 text-center text-body">
      <div className="mercury-card w-full max-w-[520px] rounded-3xl p-8 sm:p-10">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-strong/20 text-danger">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
        </span>
        <h1 className="mt-4 text-2xl font-medium text-strong">
          {tx(locale, "Terjadi kendala sementara", "A temporary error occurred")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {tx(
            locale,
            "Halaman mengalami kesalahan saat dimuat. Silakan coba muat ulang atau kembali ke beranda.",
            "The page encountered an error while loading. Please try reloading or return home.",
          )}
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="mercury-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-4xl px-5 text-sm font-medium sm:w-auto"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>{tx(locale, "Coba Lagi", "Try Again")}</span>
          </button>
          <Link
            href="/"
            className="mercury-btn-frosted inline-flex h-10 w-full items-center justify-center rounded-4xl px-5 text-sm font-medium sm:w-auto"
          >
            {tx(locale, "Kembali ke Beranda", "Back to Home")}
          </Link>
        </div>
      </div>
    </div>
  );
}
