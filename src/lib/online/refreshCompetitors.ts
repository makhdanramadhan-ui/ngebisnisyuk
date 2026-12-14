import { saveOnlineHistory, updateOnlineExtras } from "@/lib/client/onlineStorage";
import type { OnlineAnalysisResult, OnlineCompetitor } from "@/lib/online/types";

export async function refreshOnlineCompetitorsAnalysis(params: {
  current: OnlineAnalysisResult;
  storageId: string;
  nextManual: OnlineCompetitor[];
  useLiveSerpApi?: boolean;
}): Promise<OnlineAnalysisResult> {
  const { current, storageId, nextManual, useLiveSerpApi = false } = params;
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
        name: c.name,
        shopName: c.shopName,
        price: c.price,
        platform: c.platform,
        url: c.link,
      })),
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
