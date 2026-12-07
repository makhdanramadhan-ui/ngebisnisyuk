"use client";

import { ArrowLeft, Compass, History, Plus } from "lucide-react";
import Link from "next/link";

type NavbarProps = {
  variant?: "home" | "report";
};

export function Navbar({ variant = "home" }: NavbarProps) {
  return (
    <header className="no-print sticky top-0 z-40 h-[72px] w-full mercury-frosted border-x-0 border-t-0">
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5266EB] text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-[17px] font-medium tracking-tight text-[#1E1E2A]">Radiusaha</span>
            <span className="mt-0.5 hidden text-[12px] text-[#535461] sm:inline">
              Cek persaingan sebelum buka usaha
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navigasi utama">
          {variant === "home" ? (
            <>
              <a
                href="#riwayat"
                className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium text-[#272735] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
              >
                <History className="h-4 w-4 text-[#535461]" aria-hidden="true" />
                <span>Riwayat</span>
              </a>
              <a
                href="#analisis"
                className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
              >
                <span>Mulai Analisis</span>
              </a>
            </>
          ) : (
            <>
              <Link
                href="/#riwayat"
                className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium text-[#272735] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
              >
                <ArrowLeft className="h-4 w-4 text-[#535461]" aria-hidden="true" />
                <span className="hidden sm:inline">Riwayat</span>
              </Link>
              <Link
                href="/"
                className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Analisis Baru</span>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
