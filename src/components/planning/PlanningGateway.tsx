"use client";

import { ArrowRight, Check, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";
import { usePlanOptions } from "@/lib/client/planHistory";

export function PlanningGateway() {
  const { hasPlans } = usePlanOptions();

  return (
    <main className="mx-auto w-full max-w-[960px] px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
          Rencana Bisnis Baru
        </span>
        <h1 className="mt-2 text-2xl font-[480] text-strong sm:text-3xl">
          Mau merencanakan usaha seperti apa?
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Pilih jalur yang paling sesuai. Setiap mode memakai skor deterministik, simulasi balik
          modal, AI advisor, dan checklist izin yang sama-sama bisa disimpan ke dashboard.
        </p>
      </div>

      {hasPlans && (
        <div className="mt-6 flex justify-center">
          <Link
            href="/dashboard"
            className="mercury-btn-frosted inline-flex h-10 items-center gap-2 rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
          >
            <span>Lihat Dashboard &amp; Diagram</span>
            <ArrowRight className="h-4 w-4 text-accent-soft" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          href="/planning/offline"
          className="mercury-card mercury-card-hover group flex flex-col rounded-3xl p-6 sm:p-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
            <Store className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-medium text-strong">Bisnis Offline</h2>
          <p className="mt-1 text-sm text-muted">Lokasi fisik &amp; radius peta</p>
          <ul className="mt-5 space-y-2 text-xs leading-relaxed text-muted">
            {[
              "Pilih 1 dari 8 kategori UMKM (kafe, laundry, apotek, dll.)",
              "Tentukan titik peta & radius 0,5 / 1 / 2 km",
              "Skor permintaan vs kompetitor OpenStreetMap",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent-soft group-hover:text-white">
            <span>Rancang Usaha Offline</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>

        <Link
          href="/planning/online"
          className="mercury-card mercury-card-hover group flex flex-col rounded-3xl p-6 sm:p-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-medium text-strong">Bisnis Online</h2>
          <p className="mt-1 text-sm text-muted">20 niche trending &amp; marketplace</p>
          <ul className="mt-5 space-y-2 text-xs leading-relaxed text-muted">
            {[
              "Pilih niche Shopee / Tokopedia atau produk custom",
              "Benchmark harga pasar & SerpAPI hybrid lookup",
              "Hitung margin setelah admin, iklan, dan packing",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent-soft group-hover:text-white">
            <span>Rancang Usaha Online</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </main>
  );
}
