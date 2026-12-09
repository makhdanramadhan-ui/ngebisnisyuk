import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { getOnlineNiche, loadOnlineBenchmarks, scoreOnlineBusiness } from "@/lib/online/engine";
import { fetchSerpApiShopping } from "@/lib/online/serpapi";
import { OnlineAnalyzeInputSchema } from "@/lib/online/types";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = OnlineAnalyzeInputSchema.parse(body);

    const benchmarks = loadOnlineBenchmarks();
    const niche = getOnlineNiche(parsed.nicheId);

    // Benchmark-first strategy:
    // Use curated local benchmarks by default (instant & saves SerpAPI free-tier quota).
    // Call SerpAPI automatically when niche is "lainnya" (custom) OR user opts in via useLiveSerpApi.
    const shouldQuerySerpApi = parsed.nicheId === "lainnya" || parsed.useLiveSerpApi;
    const liveCompetitors = shouldQuerySerpApi
      ? await fetchSerpApiShopping(parsed.businessIdea, parsed.platform)
      : [];

    const analysis = scoreOnlineBusiness({
      rawInput: parsed,
      niche,
      diverifikasiPada: benchmarks.diverifikasiPada,
      liveCompetitors,
    });

    return NextResponse.json({ analysis }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
