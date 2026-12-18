import { NextResponse } from "next/server";
import { tryConsumeQuota } from "@/lib/ai/rateLimit";
import { handleApiError } from "@/lib/api/http";
import { loadOnlineBenchmarks, resolveOnlineNiche, scoreOnlineBusiness } from "@/lib/online/engine";
import { fetchSerpApiShoppingWithMeta, isSerpApiConfigured } from "@/lib/online/serpapi";
import {
  OnlineAnalyzeInputSchema,
  type OnlineCompetitor,
  type OnlineLiveStatus,
} from "@/lib/online/types";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = OnlineAnalyzeInputSchema.parse(body);

    const benchmarks = loadOnlineBenchmarks();
    const niche = resolveOnlineNiche(parsed.nicheId, parsed.businessIdea);
    const hasBenchmarkCompetitors = niche.id !== "lainnya" && niche.sampleCompetitors.length > 0;

    // Benchmark niche data is primary; SerpAPI runs only as fallback when uncovered (or forced via API flag).
    const wantsLive = !hasBenchmarkCompetitors || parsed.useLiveSerpApi;
    const hasPreservedLive = (parsed.preservedLiveCompetitors?.length ?? 0) > 0;

    let liveCompetitors: OnlineCompetitor[] = [];
    let liveStatus: OnlineLiveStatus = "not-requested";
    let retrievedAt: string | null = null;

    if (wantsLive && !hasPreservedLive) {
      if (!isSerpApiConfigured()) {
        liveStatus = "unconfigured";
      } else if (!(await tryConsumeQuota(request, "serpapi"))) {
        liveStatus = "quota-exceeded";
      } else {
        const result = await fetchSerpApiShoppingWithMeta(parsed.businessIdea, parsed.platform);
        liveCompetitors = result.items;
        liveStatus = result.status;
        retrievedAt = result.retrievedAt;
      }
    }

    const analysis = scoreOnlineBusiness({
      rawInput: parsed,
      niche,
      diverifikasiPada: benchmarks.diverifikasiPada,
      liveCompetitors,
      liveStatus,
      liveRequested: wantsLive,
      retrievedAt,
    });

    return NextResponse.json({ analysis }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
