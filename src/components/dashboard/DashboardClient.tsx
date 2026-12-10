"use client";

import { Check, Copy, Loader2, Sparkles, Store } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { OnlineReportView } from "@/components/online/OnlineReportView";
import { ReportDashboardClient } from "@/components/report/ReportDashboardClient";
import { formatDateId } from "@/lib/client/format";
import { getOnlineReportById, subscribeOnlineStorage } from "@/lib/client/onlineStorage";
import { parsePlanParam, planHref, usePlanOptions } from "@/lib/client/planHistory";
import { useHydrated } from "@/lib/client/useHydrated";
import type { OnlineAnalysisResult } from "@/lib/online/types";

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { plans, isLoading } = usePlanOptions();
  const hydrated = useHydrated();

  const activeParam = searchParams.get("plan");

  const activePlan = useMemo(() => {
    const parsed = parsePlanParam(activeParam);
    if (parsed) {
      const found = plans.find((plan) => plan.model === parsed.model && plan.id === parsed.id);
      if (found) return found;
    }
    return plans[0] ?? null;
  }, [activeParam, plans]);

  const [copied, setCopied] = useState(false);

  const getOnlineSnapshot = useCallback(
    () => (activePlan?.model === "online" ? getOnlineReportById(activePlan.id) : null),
    [activePlan],
  );
  const online = useSyncExternalStore(subscribeOnlineStorage, getOnlineSnapshot, () => null);
  const onlineMissing = hydrated && activePlan?.model === "online" && online === null && !isLoading;

  useEffect(() => {
    if (isLoading || !activePlan) return;
    const parsed = parsePlanParam(activeParam);
    if (!parsed || parsed.model !== activePlan.model || parsed.id !== activePlan.id) {
      router.replace(planHref(activePlan), { scroll: false });
    }
  }, [activeParam, activePlan, isLoading, router]);

  function handleOnlineUpdated(next: OnlineAnalysisResult) {
    if (next.id !== activePlan?.id) {
      router.replace(planHref({ model: "online", id: next.id }), { scroll: false });
    }
  }

  async function handleCopyLink() {
    if (!activePlan) return;
    const path =
      activePlan.model === "offline"
        ? `/laporan/${activePlan.id}`
        : `/laporan/online/${activePlan.id}`;
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Salin tautan laporan berikut:", url);
    }
  }

  if (!hydrated || (isLoading && plans.length === 0)) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-[1360px] flex-col items-center justify-center gap-3 px-4 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>Memuat rencana Anda...</span>
      </main>
    );
  }

  if (!activePlan) {
    return (
      <main className="mx-auto w-full max-w-[960px] px-4 pb-20 pt-16 sm:px-6">
        <div className="mercury-card mx-auto max-w-xl rounded-3xl p-8 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
            <Store className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-[480] text-strong">Belum ada rencana aktif</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            Mulai dengan merancang usaha offline berbasis peta atau usaha online berbasis niche
            marketplace. Hasil analisis akan tampil sebagai diagram di sini.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link
              href="/planning/offline"
              className="mercury-btn-frosted inline-flex h-11 items-center justify-center gap-2 rounded-4xl px-5 text-sm font-medium"
            >
              <Store className="h-4 w-4 text-accent-soft" aria-hidden="true" />
              <span>Rancang Usaha Offline</span>
            </Link>
            <Link
              href="/planning/online"
              className="mercury-btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-4xl px-5 text-sm font-medium"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Rancang Usaha Online</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 pb-20 pt-7 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
            {activePlan.model === "offline" ? "Bisnis Offline" : "Bisnis Online"} · Rencana Aktif
          </span>
          <h1 className="mt-1 truncate text-2xl font-[480] text-strong sm:text-3xl">
            {activePlan.title}
          </h1>
          <p className="mt-1 line-clamp-1 text-sm text-muted">
            {activePlan.subtitle} · {formatDateId(activePlan.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium"
          >
            {copied ? (
              <Check className="h-4 w-4 text-success" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 text-muted" aria-hidden="true" />
            )}
            <span>{copied ? "Tersalin" : "Bagikan"}</span>
          </button>
          <Link
            href="/planning"
            className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium"
          >
            <span>+ Rencana Baru</span>
          </Link>
        </div>
      </div>

      {activePlan.model === "offline" && (
        <ReportDashboardClient key={activePlan.id} reportId={activePlan.id} />
      )}

      {activePlan.model === "online" && online && (
        <OnlineReportView
          key={online.id}
          analysis={online}
          reportId={online.id}
          mode="workspace"
          onUpdated={handleOnlineUpdated}
        />
      )}

      {activePlan.model === "online" && onlineMissing && (
        <div className="mercury-card rounded-3xl p-8 text-center text-sm text-muted">
          <p className="font-medium text-strong">Data analisis online tidak ditemukan.</p>
          <p className="mt-1">
            Rencana ini tersimpan di perangkat lain atau sudah terhapus. Rancang ulang di mode
            online untuk melihat diagramnya.
          </p>
          <Link
            href="/planning/online"
            className="mercury-btn-primary mt-4 inline-flex h-10 items-center rounded-4xl px-4 text-sm font-medium"
          >
            Rancang Usaha Online
          </Link>
        </div>
      )}

      <AssistantWidget reportId={activePlan.model === "offline" ? activePlan.id : undefined} />
    </main>
  );
}
