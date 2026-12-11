import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { loadOnlineBenchmarks } from "@/lib/online/engine";
import { isSerpApiConfigured } from "@/lib/online/serpapi";

function computeMedianPrice(prices: number[]): number {
  if (prices.length === 0) return 45000;
  const sorted = [...prices].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const raw =
    sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  return Math.max(1000, Math.round(raw / 500) * 500);
}

export async function GET() {
  try {
    const data = loadOnlineBenchmarks();
    return NextResponse.json({
      diverifikasiPada: data.diverifikasiPada,
      sumberTarif: data.sumberTarif,
      serpApiEnabled: isSerpApiConfigured(),
      niches: data.niches.map((n) => ({
        id: n.id,
        label: n.label,
        contohProduk: n.contohProduk,
        trendScore: n.trendScore,
        feePct: n.feePct,
        medianPrice: computeMedianPrice(n.sampleCompetitors.map((c) => c.price)),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
