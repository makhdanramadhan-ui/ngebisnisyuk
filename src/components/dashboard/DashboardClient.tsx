"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Sparkles, Store } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { fetchCurrentSession } from "@/lib/auth/client";
import { cn } from "@/lib/client/format";
import { getOnlineReportById, subscribeOnlineStorage } from "@/lib/client/onlineStorage";
import { parsePlanParam, planHref, usePlanOptions } from "@/lib/client/planHistory";
import { useHydrated } from "@/lib/client/useHydrated";
import type { OnlineAnalysisResult } from "@/lib/online/types";
import { OfflineAnalyticsBoard } from "./OfflineAnalyticsBoard";
import { OnlineAnalyticsBoard } from "./OnlineAnalyticsBoard";

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { plans, isLoading } = usePlanOptions();
  const hydrated = useHydrated();

  const { data: session } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
  });

  const firstName = useMemo(() => {
    const raw = session?.status === "authenticated" ? session.user?.name : null;
    const trimmed = raw?.trim();
    if (!trimmed) return "Wirausaha";
    return trimmed.split(/\s+/)[0] || "Wirausaha";
  }, [session]);

  const activeParam = searchParams.get("plan");

  const activePlan = useMemo(() => {
    const parsed = parsePlanParam(activeParam);
    if (parsed) {
      const found = plans.find((plan) => plan.model === parsed.model && plan.id === parsed.id);
      if (found) return found;
    }
    return plans[0] ?? null;
  }, [activeParam, plans]);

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

  if (!hydrated || (isLoading && plans.length === 0)) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col items-center justify-center gap-3 px-4 text-sm text-muted">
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
            marketplace. Hasil analisis akan tampil dalam visualisasi grafik di sini.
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
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      {/* Greeting Header */}
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-strong sm:text-[30px]">
          Halo {firstName},
        </h1>
        <p className="mt-0.5 text-base font-medium text-muted sm:text-[19px]">
          {activePlan.model === "offline"
            ? `Ringkasan analitik rencana ${activePlan.title.toLowerCase()} Anda.`
            : `Ringkasan analitik rencana toko online ${activePlan.title.toLowerCase()} Anda.`}
        </p>
      </div>

      {/* Horizontal Plan Switcher Pills (Left) + Analytics Section Title (Right) */}
      <div className="mb-5 grid grid-cols-1 items-center gap-3 xl:grid-cols-12">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:col-span-7">
          <Link
            href="/planning"
            aria-label="Buat rencana usaha baru"
            title="Buat rencana usaha baru"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-strong text-canvas shadow-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Link>

          {plans.slice(0, 6).map((plan) => {
            const isActive = activePlan.key === plan.key;
            return (
              <Link
                key={plan.key}
                href={planHref(plan)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors",
                  isActive
                    ? "border-accent-soft/75 bg-raised text-strong shadow-xs"
                    : "border-line/12 bg-surface/75 text-muted hover:border-line/25 hover:text-strong",
                )}
              >
                {isActive && (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-success" aria-hidden="true" />
                )}
                <span className="max-w-[165px] truncate">{plan.title}</span>
                <span className="text-[10.5px] opacity-70">
                  ({plan.model === "offline" ? "Offline" : "Online"})
                </span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center justify-between xl:col-span-5">
          <h2 className="text-lg font-semibold tracking-[-0.01em] text-strong sm:text-[21px]">
            {activePlan.model === "offline"
              ? "Analitik Mendalam & Komposisi"
              : "Analitik Niche, Harga & Profit"}
          </h2>
        </div>
      </div>

      {activePlan.model === "offline" && (
        <OfflineAnalyticsBoard key={activePlan.id} reportId={activePlan.id} />
      )}

      {activePlan.model === "online" && online && (
        <OnlineAnalyticsBoard
          key={online.id}
          analysis={online}
          reportId={online.id}
          onUpdated={handleOnlineUpdated}
        />
      )}

      {activePlan.model === "online" && onlineMissing && (
        <div className="mercury-card rounded-3xl p-8 text-center text-sm text-muted">
          <p className="font-medium text-strong">Data analisis online tidak ditemukan.</p>
          <p className="mt-1">
            Rencana ini tersimpan di perangkat lain atau sudah terhapus. Rancang ulang di mode
            online untuk melihat grafiknya.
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
