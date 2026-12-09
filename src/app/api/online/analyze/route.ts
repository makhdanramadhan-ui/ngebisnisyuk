import { NextResponse } from "next/server";
import { tryConsumeQuota } from "@/lib/ai/rateLimit";
import { handleApiError } from "@/lib/api/http";
import { getOnlineNiche, loadOnlineBenchmarks, scoreOnlineBusiness } from "@/lib/online/engine";
import { fetchSerpApiShopping, isSerpApiConfigured } from "@/lib/online/serpapi";
import { OnlineAnalyzeInputSchema } from "@/lib/online/types";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = OnlineAnalyzeInputSchema.parse(body);

    const benchmarks = loadOnlineBenchmarks();
    const niche = getOnlineNiche(parsed.nicheId);

    const shouldQuerySerpApi =
      (parsed.nicheId === "lainnya" || parsed.useLiveSerpApi) &&
      isSerpApiConfigured() &&
      (await tryConsumeQuota(request, "serpapi"));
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
