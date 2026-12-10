"use client";

import {
  ArrowRight,
  Calculator,
  Check,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import Link from "next/link";
import { usePlanOptions } from "@/lib/client/planHistory";

const OFFLINE_POINTS = [
  "Pilih 1 dari 8 kategori UMKM (kafe, laundry, apotek, dll.)",
  "Tentukan titik peta & radius 0,5 / 1 / 2 km",
  "Skor permintaan vs kompetitor OpenStreetMap",
];

const ONLINE_POINTS = [
  "Pilih 20 niche Shopee / Tokopedia atau produk custom",
  "Benchmark harga pasar & SerpAPI hybrid lookup",
  "Hitung margin setelah admin, iklan, dan packing",
];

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
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-muted">
          Pilih jalur yang paling sesuai. Setiap mode memakai skor deterministik, simulasi balik
          modal, AI advisor, dan checklist izin yang sama-sama tersimpan ke dashboard.
        </p>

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
          className="planning-glow-card group flex min-h-[320px] flex-col justify-between rounded-[28px] p-6 sm:p-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
        >
          <div className="relative z-10">
            <span className="planning-glow-icon flex h-12 w-12 items-center justify-center rounded-2xl text-accent-soft transition-transform duration-300 group-hover:scale-105">
              <Store className="h-5 w-5" aria-hidden="true" />
            </span>

            <h2 className="mt-6 text-2xl font-medium tracking-[-0.01em] text-strong">
              Bisnis Offline
            </h2>
            <p className="mt-1 text-sm text-muted">Lokasi fisik &amp; radius peta</p>

            <ul className="mt-5 space-y-2.5 text-xs leading-relaxed text-muted sm:text-[13px]">
              {OFFLINE_POINTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-soft"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <span className="relative z-10 mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-strong transition-colors group-hover:text-accent-soft">
            <span>Rancang Usaha Offline</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </Link>

        {/* Card 2: Bisnis Online (Mercury Cool Teal-Blue Glow) */}
        <Link
          href="/planning/online"
          data-glow="teal"
          className="planning-glow-card group flex min-h-[320px] flex-col justify-between rounded-[28px] p-6 sm:p-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-info"
        >
          <div className="relative z-10">
            <span className="planning-glow-icon flex h-12 w-12 items-center justify-center rounded-2xl text-info transition-transform duration-300 group-hover:scale-105">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>

            <h2 className="mt-6 text-2xl font-medium tracking-[-0.01em] text-strong">
              Bisnis Online
            </h2>
            <p className="mt-1 text-sm text-muted">20 niche trending &amp; marketplace</p>

            <ul className="mt-5 space-y-2.5 text-xs leading-relaxed text-muted sm:text-[13px]">
              {ONLINE_POINTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <span className="relative z-10 mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-strong transition-colors group-hover:text-info">
            <span>Rancang Usaha Online</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </Link>
      </div>

      {/* Subtle Credibility Strip (inspired by reference bottom metadata bar) */}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
          <span>Skor Peluang Deterministik</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Calculator className="h-3.5 w-3.5 text-info" aria-hidden="true" />
          <span>Simulasi Balik Modal (BEP)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          <span>AI Advisor &amp; Checklist Izin</span>
        </span>
      </div>
    </main>
  );
}
