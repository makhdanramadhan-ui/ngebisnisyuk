"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderKanban, Loader2, Sparkles, Store, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  deleteUserOnlinePlan,
  fetchCurrentSession,
  fetchUserOnlinePlanById,
  type UserReportSummary,
} from "@/lib/auth/client";
import { ApiClientError, deleteReport } from "@/lib/client/api";
import { tx, useLocale, type Locale } from "@/lib/client/locale";
import {
  getOnlineReportById,
  removeOnlineHistoryItem,
  saveOnlineHistory,
  subscribeOnlineStorage,
  updateOnlineExtras,
  type OnlineStoredExtras,
} from "@/lib/client/onlineStorage";
import {
  parsePlanParam,
  planHref,
  usePlanOptions,
  type PlanOption,
} from "@/lib/client/planHistory";
import { removeReportHistoryItem } from "@/lib/client/storage";
import { useHydrated } from "@/lib/client/useHydrated";
import type { OnlineAnalysisResult } from "@/lib/online/types";

function DashboardBoardLoading() {
  const { locale } = useLocale();
  return (
    <div
      className="flex min-h-[860px] flex-col items-center justify-center gap-3 text-sm text-muted"
      aria-busy="true"
    >
      <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
      <span>{tx(locale, "Memuat analitik rencana...", "Loading plan analytics...")}</span>
    </div>
  );
}

const OfflineAnalyticsBoard = dynamic(
  () => import("./OfflineAnalyticsBoard").then((mod) => mod.OfflineAnalyticsBoard),
  { ssr: false, loading: () => <DashboardBoardLoading /> },
);

const OnlineAnalyticsBoard = dynamic(
  () => import("./OnlineAnalyticsBoard").then((mod) => mod.OnlineAnalyticsBoard),
  { ssr: false, loading: () => <DashboardBoardLoading /> },
);

const AssistantWidget = dynamic(
  () => import("@/components/assistant/AssistantWidget").then((mod) => mod.AssistantWidget),
  { ssr: false, loading: () => null },
);

const PlanManagerDrawer = dynamic(
  () => import("./PlanManagerDrawer").then((mod) => mod.PlanManagerDrawer),
  { ssr: false, loading: () => null },
);

function DashboardGreeting({ firstName, subtitle }: { firstName: string; subtitle: string }) {
  const { locale } = useLocale();
  return (
    <div className="mb-4">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-strong sm:text-[30px]">
        {tx(locale, `Halo ${firstName},`, `Hello ${firstName},`)}
      </h1>
      <p className="mt-0.5 line-clamp-2 min-h-[3rem] text-base font-medium text-muted sm:min-h-[1.75rem] sm:text-[19px]">
        {subtitle}
      </p>
    </div>
  );
}

function defaultSubtitle(locale: Locale) {
  return tx(
    locale,
    "Ringkasan analitik dan simulasi rencana bisnis Anda.",
    "Analytics and simulation summary for your business plan.",
  );
}

export function DashboardLoading({ firstName }: { firstName?: string }) {
  const { locale } = useLocale();
  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-8">
      <DashboardGreeting
        firstName={firstName ?? tx(locale, "Wirausaha", "Entrepreneur")}
        subtitle={defaultSubtitle(locale)}
      />
      <div
        className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-sm text-muted"
        aria-busy="true"
      >
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>{tx(locale, "Memuat rencana Anda...", "Loading your plans...")}</span>
      </div>
    </main>
  );
}

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { locale } = useLocale();
  const { plans, isLoading } = usePlanOptions();
  const hydrated = useHydrated();
  const [planToDelete, setPlanToDelete] = useState<PlanOption | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [managerOpen, setManagerOpen] = useState(false);
  const { data: session } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
  });

  const firstName = useMemo(() => {
    const raw = session?.status === "authenticated" ? session.user?.name : null;
    const trimmed = raw?.trim();
    if (!trimmed) return tx(locale, "Wirausaha", "Entrepreneur");
    return trimmed.split(/\s+/)[0] || tx(locale, "Wirausaha", "Entrepreneur");
  }, [locale, session]);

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
  const localOnline = useSyncExternalStore(subscribeOnlineStorage, getOnlineSnapshot, () => null);

  const { data: remoteOnlineData, isLoading: isLoadingRemoteOnline } = useQuery({
    queryKey: ["online-plan", activePlan?.id],
    queryFn: () => fetchUserOnlinePlanById(activePlan!.id),
    enabled: Boolean(
      activePlan?.model === "online" && !localOnline && session?.status === "authenticated",
    ),
    staleTime: 30_000,
    retry: false,
  });

  useEffect(() => {
    if (!remoteOnlineData?.analysis) return;
    saveOnlineHistory(remoteOnlineData.analysis);
    if (remoteOnlineData.extras && Object.keys(remoteOnlineData.extras).length > 0) {
      updateOnlineExtras(
        remoteOnlineData.analysis.id,
        remoteOnlineData.extras as Partial<OnlineStoredExtras>,
      );
    }
  }, [remoteOnlineData]);

  const online = localOnline ?? remoteOnlineData?.analysis ?? null;
  const onlineMissing =
    hydrated &&
    activePlan?.model === "online" &&
    online === null &&
    !isLoading &&
    !isLoadingRemoteOnline;

  useEffect(() => {
    if (isLoading || !activePlan) return;
    const parsed = parsePlanParam(activeParam);
    if (!parsed || parsed.model !== activePlan.model || parsed.id !== activePlan.id) {
      router.replace(planHref(activePlan), { scroll: false });
    }
  }, [activeParam, activePlan, isLoading, router]);

  useEffect(() => {
    if (!planToDelete) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isDeleting) {
        setPlanToDelete(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [planToDelete, isDeleting]);

  function handleOnlineUpdated(next: OnlineAnalysisResult) {
    if (next.id !== activePlan?.id) {
      router.replace(planHref({ model: "online", id: next.id }), { scroll: false });
    }
  }

  async function handleConfirmDelete() {
    if (!planToDelete || isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);

    const target = planToDelete;
    const remaining = plans.filter((plan) => plan.key !== target.key);

    try {
      if (target.model === "offline") {
        try {
          await deleteReport(target.id);
        } catch (err) {
          // Allow cleanup if report only exists in localStorage or auth is unavailable
          if (
            !(err instanceof ApiClientError) ||
            (err.status !== 404 && err.status !== 401 && err.status !== 503)
          ) {
            throw err;
          }
        }
        removeReportHistoryItem(target.id);
        queryClient.setQueryData<UserReportSummary[] | undefined>(["reports", "history"], (prev) =>
          prev ? prev.filter((item) => item.id !== target.id) : prev,
        );
        void queryClient.invalidateQueries({ queryKey: ["reports", "history"] });
      } else {
        await deleteUserOnlinePlan(target.id);
        removeOnlineHistoryItem(target.id);
        void queryClient.invalidateQueries({ queryKey: ["online-plans", "history"] });
      }

      setPlanToDelete(null);

      if (activePlan?.key === target.key) {
        if (remaining[0]) {
          router.replace(planHref(remaining[0]), { scroll: false });
        } else {
          router.replace("/dashboard", { scroll: false });
        }
      }
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : tx(
              locale,
              "Gagal menghapus rencana bisnis. Silakan coba lagi.",
              "Failed to delete the business plan. Please try again.",
            ),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (!hydrated || (isLoading && plans.length === 0)) {
    return <DashboardLoading firstName={firstName} />;
  }

  if (!activePlan) {
    return (
      <main className="mx-auto w-full max-w-[960px] px-4 pb-20 pt-16 sm:px-6">
        <div className="mercury-card mx-auto max-w-xl rounded-3xl p-8 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
            <Store className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-[480] text-strong">
            {tx(locale, "Belum ada rencana aktif", "No active plans yet")}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            {tx(
              locale,
              "Mulai dengan merancang usaha offline berbasis peta atau usaha online berbasis niche marketplace. Hasil analisis akan tampil dalam visualisasi grafik di sini.",
              "Start by designing a map-based offline business or a marketplace niche-based online business. The analysis results will appear here as charts.",
            )}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link
              href="/planning/offline"
              className="mercury-btn-frosted inline-flex h-11 items-center justify-center gap-2 rounded-4xl px-5 text-sm font-medium"
            >
              <Store className="h-4 w-4 text-accent-soft" aria-hidden="true" />
              <span>{tx(locale, "Rancang Usaha Offline", "Design Offline Business")}</span>
            </Link>
            <Link
              href="/planning/online"
              className="mercury-btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-4xl px-5 text-sm font-medium"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{tx(locale, "Rancang Usaha Online", "Design Online Business")}</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-8">
      <DashboardGreeting
        firstName={firstName}
        subtitle={
          activePlan.model === "offline"
            ? tx(
                locale,
                `Ringkasan analitik rencana ${activePlan.title.toLowerCase()} Anda.`,
                `Analytics summary for your ${activePlan.title.toLowerCase()} plan.`,
              )
            : tx(
                locale,
                `Ringkasan analitik rencana toko online ${activePlan.title.toLowerCase()} Anda.`,
                `Analytics summary for your ${activePlan.title.toLowerCase()} online store plan.`,
              )
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-[-0.01em] text-strong sm:text-[21px]">
          {activePlan.model === "offline"
            ? tx(locale, "Analitik Mendalam & Komposisi", "Deep Analytics & Composition")
            : tx(locale, "Analitik Niche, Harga & Profit", "Niche, Pricing & Profit Analytics")}
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setManagerOpen(true)}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-xs font-medium"
          >
            <FolderKanban className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
            <span>{tx(locale, "Kelola Rencana", "Manage Plans")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setPlanToDelete(activePlan);
            }}
            aria-label={tx(
              locale,
              `Hapus rencana ${activePlan.title}`,
              `Delete plan ${activePlan.title}`,
            )}
            title={tx(
              locale,
              `Hapus rencana ${activePlan.title}`,
              `Delete plan ${activePlan.title}`,
            )}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-danger-strong/20 hover:text-danger focus-visible:outline-2 focus-visible:outline-danger"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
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
          <p className="font-medium text-strong">
            {tx(locale, "Data analisis online tidak ditemukan.", "Online analysis data not found.")}
          </p>
          <p className="mt-1">
            {tx(
              locale,
              "Rencana ini tersimpan di perangkat lain atau sudah terhapus. Rancang ulang di mode online untuk melihat grafiknya.",
              "This plan is stored on another device or has been deleted. Recreate it in online mode to view its charts.",
            )}
          </p>
          <Link
            href="/planning/online"
            className="mercury-btn-primary mt-4 inline-flex h-10 items-center rounded-4xl px-4 text-sm font-medium"
          >
            {tx(locale, "Rancang Usaha Online", "Design Online Business")}
          </Link>
        </div>
      )}

      <AssistantWidget key={activePlan.key} plan={{ type: activePlan.model, id: activePlan.id }} />

      {planToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-plan-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!isDeleting) setPlanToDelete(null);
          }}
        >
          <div
            className="mercury-card w-full max-w-md rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-danger-strong/20 text-danger">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 id="delete-plan-title" className="text-base font-semibold text-strong">
                  {tx(locale, "Hapus rencana bisnis?", "Delete business plan?")}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {tx(locale, "Rencana ", "The plan ")}
                  <strong className="font-semibold text-strong">{planToDelete.title}</strong>
                  {tx(
                    locale,
                    ` (${planToDelete.model === "offline" ? "Bisnis Offline" : "Bisnis Online"}) beserta hasil simulasinya akan dihapus permanen.`,
                    ` (${planToDelete.model === "offline" ? "Offline Business" : "Online Business"}) and its simulation results will be permanently deleted.`,
                  )}
                </p>
              </div>
            </div>

            {deleteError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-danger/30 bg-danger-strong/15 px-3 py-2 text-xs text-danger"
              >
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setPlanToDelete(null)}
                className="mercury-btn-frosted inline-flex h-10 items-center rounded-full px-4 text-xs font-medium disabled:opacity-50"
              >
                {tx(locale, "Batal", "Cancel")}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-danger-strong px-4 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>{tx(locale, "Menghapus...", "Deleting...")}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tx(locale, "Hapus Rencana", "Delete Plan")}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {managerOpen && (
        <PlanManagerDrawer
          open
          onClose={() => setManagerOpen(false)}
          activePlanKey={activePlan?.key}
          onRequestDelete={(plan) => {
            setDeleteError(null);
            setPlanToDelete(plan);
          }}
          isAuthenticated={session?.status === "authenticated"}
        />
      )}
    </main>
  );
}
