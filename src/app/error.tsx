"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-16 text-center text-body">
      <div className="mercury-card w-full max-w-[520px] rounded-3xl p-8 sm:p-10">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-strong/20 text-danger">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-medium text-strong">Terjadi kendala sementara</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Halaman mengalami kesalahan saat dimuat. Silakan coba muat ulang atau kembali ke beranda.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="mercury-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-4xl px-5 text-sm font-medium sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
          <Link
            href="/"
            className="mercury-btn-frosted inline-flex h-10 w-full items-center justify-center rounded-4xl px-5 text-sm font-medium sm:w-auto"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
