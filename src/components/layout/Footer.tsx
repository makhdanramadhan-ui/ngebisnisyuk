"use client";

import Link from "next/link";
import { tx, useLocale } from "@/lib/client/locale";

export function Footer() {
  const { locale } = useLocale();

  return (
    <footer className="border-t border-line/10 bg-canvas py-6">
      <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-4 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
        <p>
          <strong className="font-medium text-strong">Ngebisnisyuk!</strong> —{" "}
          {tx(locale, "Siap Membantu Bisnis Impianmu.", "Ready to Build Your Dream Business.")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link
            prefetch={false}
            href="/privasi"
            className="text-muted transition-colors hover:text-strong"
          >
            {tx(locale, "Kebijakan Privasi", "Privacy Policy")}
          </Link>
          <Link
            prefetch={false}
            href="/ketentuan"
            className="text-muted transition-colors hover:text-strong"
          >
            {tx(locale, "Syarat & Ketentuan", "Terms & Conditions")}
          </Link>
          <span className="hidden text-line/20 sm:inline" aria-hidden="true">
            ·
          </span>
          <p>
            {tx(
              locale,
              "Data peta & POI: OpenStreetMap · Rumus skor & BEP deterministik",
              "Map & POI data: OpenStreetMap · Deterministic scoring & BEP formulas",
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
