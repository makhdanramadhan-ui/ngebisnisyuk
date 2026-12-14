"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useSyncExternalStore } from "react";
import { fetchUserOnlinePlans, fetchUserReports } from "@/lib/auth/client";
import { CATEGORY_META } from "@/lib/client/constants";
import { resolveCanonicalCategory } from "@/lib/client/format";
import { loadOnlineHistory, subscribeOnlineStorage } from "@/lib/client/onlineStorage";
import { getReportHistory, subscribeStorage, type ReportHistoryItem } from "@/lib/client/storage";
import type { OnlineAnalysisResult, OnlinePlatform } from "@/lib/online/types";

export type PlanModel = "offline" | "online";

export type PlanOption = {
  key: string;
  model: PlanModel;
  id: string;
  title: string;
  subtitle: string;
  score: number | null;
  createdAt: string;
  updatedAt?: string;
  isFavorite?: boolean;
  isArchived?: boolean;
};

const EMPTY_PLANS: PlanOption[] = [];

const PLATFORM_LABEL: Record<OnlinePlatform, string> = {
  shopee: "Shopee",
  tokopedia: "Tokopedia",
  keduanya: "Shopee & Tokopedia",
};

let cachedOfflineHistoryRef: ReportHistoryItem[] | undefined;
let cachedOnlineHistoryRef: OnlineAnalysisResult[] | undefined;
let cachedLocalPlansSnapshot: PlanOption[] = EMPTY_PLANS;

export function getLocalPlansSnapshot(): PlanOption[] {
  const offlineHistory = getReportHistory();
  const onlineHistory = loadOnlineHistory();

  if (offlineHistory === cachedOfflineHistoryRef && onlineHistory === cachedOnlineHistoryRef) {
    return cachedLocalPlansSnapshot;
  }

  cachedOfflineHistoryRef = offlineHistory;
  cachedOnlineHistoryRef = onlineHistory;

  if (offlineHistory.length === 0 && onlineHistory.length === 0) {
    cachedLocalPlansSnapshot = EMPTY_PLANS;
    return cachedLocalPlansSnapshot;
  }

  const map = new Map<string, PlanOption>();

  for (const item of offlineHistory) {
    const meta = item.category ? CATEGORY_META[item.category] : null;
    map.set(`offline:${item.reportId}`, {
      key: `offline:${item.reportId}`,
      model: "offline",
      id: item.reportId,
      title: meta ? meta.label : "Analisis Lokasi",
      subtitle: item.address,
      score: item.topScore,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
      isFavorite: false,
      isArchived: false,
    });
  }

  for (const item of onlineHistory) {
    map.set(`online:${item.id}`, {
      key: `online:${item.id}`,
      model: "online",
      id: item.id,
      title: item.nicheLabel,
      subtitle: `${item.businessIdea} · ${PLATFORM_LABEL[item.platform]}`,
      score: item.score,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
      isFavorite: false,
      isArchived: false,
    });
  }

  cachedLocalPlansSnapshot = [...map.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  return cachedLocalPlansSnapshot;
}

function subscribeLocalPlans(listener: () => void): () => void {
  const unsubscribeOffline = subscribeStorage(listener);
  const unsubscribeOnline = subscribeOnlineStorage(listener);
  return () => {
    unsubscribeOffline();
    unsubscribeOnline();
  };
}

export function getServerLocalPlans(): PlanOption[] {
  return EMPTY_PLANS;
}

export function useLocalPlans(): PlanOption[] {
  return useSyncExternalStore(subscribeLocalPlans, getLocalPlansSnapshot, getServerLocalPlans);
}

export function usePlanOptions(options: { includeArchived?: boolean } = {}): {
  plans: PlanOption[];
  hasPlans: boolean;
  isLoading: boolean;
} {
  const includeArchived = Boolean(options.includeArchived);
  const localPlans = useLocalPlans();
  const { data: remoteReports, isLoading: isLoadingOffline } = useQuery({
    queryKey: ["reports", "history", includeArchived ? "all" : "active"],
    queryFn: () => fetchUserReports(includeArchived),
    staleTime: 30_000,
    retry: false,
  });
  const { data: remoteOnlinePlans, isLoading: isLoadingOnline } = useQuery({
    queryKey: ["online-plans", "history", includeArchived ? "all" : "active"],
    queryFn: () => fetchUserOnlinePlans(includeArchived),
    staleTime: 30_000,
    retry: false,
  });

  const plans = useMemo<PlanOption[]>(() => {
    const map = new Map<string, PlanOption>();
    for (const plan of localPlans) {
      map.set(plan.key, plan);
    }
    if (remoteReports) {
      for (const report of remoteReports) {
        const key = `offline:${report.id}`;
        const category = resolveCanonicalCategory(report.jenis);
        const meta = category ? CATEGORY_META[category] : null;
        const fallbackTitle = meta ? meta.label : "Analisis Lokasi";
        map.set(key, {
          key,
          model: "offline",
          id: report.id,
          title: report.title?.trim() || fallbackTitle,
          subtitle: report.address || `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`,
          score: report.topScore,
          createdAt: report.createdAt,
          updatedAt: report.updatedAt ?? report.createdAt,
          isFavorite: Boolean(report.isFavorite),
          isArchived: Boolean(report.isArchived),
        });
      }
    }
    if (remoteOnlinePlans) {
      for (const online of remoteOnlinePlans) {
        const key = `online:${online.id}`;
        map.set(key, {
          key,
          model: "online",
          id: online.id,
          title: online.title?.trim() || online.nicheLabel,
          subtitle: `${online.businessIdea} · ${PLATFORM_LABEL[online.platform]}`,
          score: online.score,
          createdAt: online.createdAt,
          updatedAt: online.updatedAt ?? online.createdAt,
          isFavorite: Boolean(online.isFavorite),
          isArchived: Boolean(online.isArchived),
        });
      }
    }
    return [...map.values()]
      .filter((plan) => (includeArchived ? true : !plan.isArchived))
      .sort((a, b) => {
        const favDiff = Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite));
        if (favDiff !== 0) return favDiff;
        const bTime = new Date(b.updatedAt ?? b.createdAt).getTime();
        const aTime = new Date(a.updatedAt ?? a.createdAt).getTime();
        return bTime - aTime;
      });
  }, [includeArchived, localPlans, remoteReports, remoteOnlinePlans]);

  return { plans, hasPlans: plans.length > 0, isLoading: isLoadingOffline || isLoadingOnline };
}

export function parsePlanParam(
  param: string | null | undefined,
): { model: PlanModel; id: string } | null {
  if (!param) return null;
  const separator = param.indexOf(":");
  if (separator <= 0) return null;
  const model = param.slice(0, separator);
  const id = param.slice(separator + 1);
  if ((model !== "offline" && model !== "online") || !id) return null;
  return { model, id };
}

export function planHref(plan: Pick<PlanOption, "model" | "id">): string {
  return `/dashboard?plan=${plan.model}:${encodeURIComponent(plan.id)}`;
}
