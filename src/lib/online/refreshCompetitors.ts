import { saveOnlineHistory, updateOnlineExtras } from "@/lib/client/onlineStorage";
import type { OnlineAnalysisResult, OnlineCompetitor } from "@/lib/online/types";

export async function refreshOnlineCompetitorsAnalysis(params: {
  current: OnlineAnalysisResult;
  storageId: string;
  nextManual: OnlineCompetitor[];
  useLiveSerpApi?: boolean;
  forceLiveRefresh?: boolean;
}): Promise<OnlineAnalysisResult> {
  const {
    current,
    storageId,
    nextManual,
    useLiveSerpApi = false,
    forceLiveRefresh = false,
  } = params;
  const preservedLiveCompetitors = forceLiveRefresh
    ? []
    : current.competitors.filter((c) => !c.isManual && c.dataSource === "live");

  const res = await fetch("/api/online/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      businessIdea: current.businessIdea,
      nicheId: current.nicheId,
      platform: current.platform,
      plannedPrice: current.plannedPrice,
      hppPerUnit: current.hppPerUnit,
      packingCostPerUnit: current.packingCostPerUnit,
      adsPct: current.adsPct,
      manualCompetitors: nextManual.map((c) => ({
        id: c.id,
        name: c.name,
        shopName: c.shopName,
        price: c.price,
        platform: c.platform,
        monthlySold: c.monthlySold ?? null,
        reviewCount: c.reviewCount ?? null,
        rating: c.rating ?? null,
        link: c.link,
        shopUrl: c.shopUrl,
        isManual: true,
        dataSource: "manual" as const,
        provenance: c.provenance,
      })),
      ...(preservedLiveCompetitors.length > 0 ? { preservedLiveCompetitors } : {}),
      useLiveSerpApi,
    }),
  });

  const json = (await res.json()) as { analysis?: OnlineAnalysisResult; error?: string };
  if (!res.ok || !json.analysis) {
    throw new Error(json.error || "Gagal memperbarui analisis kompetitor.");
  }

  const updated: OnlineAnalysisResult = {
    ...json.analysis,
    id: current.id,
  };

  saveOnlineHistory(updated);
  updateOnlineExtras(storageId, {});
  return updated;
}
