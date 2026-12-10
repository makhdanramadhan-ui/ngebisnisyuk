"use client";

import { ArrowRight, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";
import { usePlanOptions } from "@/lib/client/planHistory";

export function PlanningGateway() {
  const { hasPlans } = usePlanOptions();

  return (
    <main className="relative isolate mx-auto w-full max-w-[1000px] px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="planning-grid-bg pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]"
      />

      {/* Header */}
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line/12 bg-surface/80 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-accent-soft backdrop-blur-md">
          Rencana Bisnis Baru
        </span>
        <h1 className="mt-3 text-2xl font-[480] tracking-[-0.015em] text-strong sm:text-4xl">
          Mau merencanakan usaha seperti apa?
        </h1>

        {hasPlans && (
          <div className="mt-5 flex justify-center">
            <Link
              href="/dashboard"
              className="mercury-btn-frosted inline-flex h-9 items-center gap-2 rounded-4xl px-4 text-xs font-medium sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
            >
              <span>Lihat Dashboard &amp; Diagram</span>
              <ArrowRight className="h-4 w-4 text-accent-soft" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {/* Luminous Mercury Dual Cards */}
      <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Card 1: Bisnis Offline (Mercury Indigo Glow) */}
        <Link
          href="/planning/offline"
          data-glow="indigo"
          className="planning-glow-card group flex min-h-[220px] flex-col items-center justify-center gap-4 rounded-[28px] p-8 text-center sm:min-h-[250px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
        >
          <span className="planning-glow-icon relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl text-accent-soft transition-transform duration-300 group-hover:scale-105">
            <Store className="h-6 w-6" aria-hidden="true" />
          </span>

          <h2 className="relative z-10 text-2xl font-medium tracking-[-0.015em] text-strong transition-colors group-hover:text-accent-soft sm:text-[26px]">
            Bisnis Offline
          </h2>
        </Link>

        {/* Card 2: Bisnis Online (Mercury Cool Teal-Blue Glow) */}
        <Link
          href="/planning/online"
          data-glow="teal"
          className="planning-glow-card group flex min-h-[220px] flex-col items-center justify-center gap-4 rounded-[28px] p-8 text-center sm:min-h-[250px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-info"
        >
          <span className="planning-glow-icon relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl text-info transition-transform duration-300 group-hover:scale-105">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </span>

          <h2 className="relative z-10 text-2xl font-medium tracking-[-0.015em] text-strong transition-colors group-hover:text-info sm:text-[26px]">
            Bisnis Online
          </h2>
        </Link>
      </div>
    </main>
  );
}
