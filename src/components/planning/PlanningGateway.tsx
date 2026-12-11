"use client";

import { ArrowRight, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";
import { usePlanOptions } from "@/lib/client/planHistory";

export function PlanningGateway() {
  const { hasPlans } = usePlanOptions();

  return (
    <main className="relative isolate mx-auto flex min-h-[calc(100vh-148px)] w-full max-w-[920px] flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="planning-grid-bg pointer-events-none absolute inset-x-0 inset-y-4 -z-10"
      />

      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-balance text-3xl font-[480] leading-[1.15] tracking-[-0.02em] text-strong sm:text-[40px]">
          Mau merencanakan usaha seperti apa?
        </h1>

        {hasPlans && (
          <div className="mt-6 flex justify-center">
            <Link
              href="/dashboard"
              className="mercury-btn-frosted inline-flex h-11 items-center gap-2 rounded-4xl px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
            >
              <span>Lihat Dashboard &amp; Diagram</span>
              <ArrowRight className="h-4 w-4 text-accent-soft" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {/* Luminous Mercury Neon Dual Choice Cards */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <Link
          href="/planning/offline"
          data-glow="indigo"
          className="planning-glow-card group flex min-h-[230px] flex-col items-center justify-center gap-4 rounded-[28px] p-8 text-center sm:min-h-[260px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
        >
          <span className="planning-glow-icon relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105">
            <Store className="h-6 w-6" aria-hidden="true" />
          </span>

          <h2 className="planning-glow-title relative z-10 text-2xl font-medium tracking-[-0.015em] sm:text-[26px]">
            Bisnis Offline
          </h2>
        </Link>

        <Link
          href="/planning/online"
          data-glow="teal"
          className="planning-glow-card group flex min-h-[230px] flex-col items-center justify-center gap-4 rounded-[28px] p-8 text-center sm:min-h-[260px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-info"
        >
          <span className="planning-glow-icon relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </span>

          <h2 className="planning-glow-title relative z-10 text-2xl font-medium tracking-[-0.015em] sm:text-[26px]">
            Bisnis Online
          </h2>
        </Link>
      </div>
    </main>
  );
}
