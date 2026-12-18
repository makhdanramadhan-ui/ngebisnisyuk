"use client";

import { Loader2, SearchX } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { tx, useLocale } from "@/lib/client/locale";
import { getOnlineReportById, subscribeOnlineStorage } from "@/lib/client/onlineStorage";
import { useHydrated } from "@/lib/client/useHydrated";
import { OnlineReportView } from "./OnlineReportView";

export function OnlineReportShare({ id }: { id: string }) {
  const { locale } = useLocale();
  const hydrated = useHydrated();
  const analysis = useSyncExternalStore(
    subscribeOnlineStorage,
    () => getOnlineReportById(id),
    () => null,
  );

  if (!hydrated) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-[1360px] flex-col items-center justify-center gap-3 px-4 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>{tx(locale, "Memuat laporan online...", "Loading online report...")}</span>
      </main>
    );
  }

  if (!analysis) {
    return (
      <main className="mx-auto w-full max-w-[960px] px-4 pb-20 pt-16 sm:px-6">
        <div className="mercury-card mx-auto max-w-xl rounded-3xl p-8 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
            <SearchX className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-[480] text-strong">
            {tx(locale, "Laporan online tidak ditemukan", "Online report not found")}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            {tx(
              locale,
              "Laporan online tersimpan di perangkat pembuatnya. Minta pembuat untuk membuka dashboard dan menyalin ulang tautan laporan, atau rancang usaha online baru.",
              "Online reports are stored on the creator's device. Ask the creator to open their dashboard and copy the report link again, or create a new online business plan.",
            )}
          </p>
          <Link
            href="/planning/online"
            className="mercury-btn-primary mt-6 inline-flex h-10 items-center rounded-4xl px-4 text-sm font-medium"
          >
            {tx(locale, "Rancang Usaha Online", "Plan Online Business")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 pb-20 pt-7 sm:px-6 lg:px-8">
      <div className="mb-5">
        <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
          {tx(
            locale,
            "Laporan Usaha Online · Tautan Dibagikan",
            "Online Business Report · Shared Link",
          )}
        </span>
        <h1 className="mt-1 text-2xl font-[480] text-strong sm:text-3xl">{analysis.nicheLabel}</h1>
        <p className="mt-1 line-clamp-1 text-sm text-muted">{analysis.businessIdea}</p>
      </div>
      <OnlineReportView analysis={analysis} reportId={id} mode="readonly" />
    </main>
  );
}
