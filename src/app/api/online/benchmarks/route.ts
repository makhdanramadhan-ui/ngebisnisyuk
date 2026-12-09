import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { loadOnlineBenchmarks } from "@/lib/online/engine";
import { isSerpApiConfigured } from "@/lib/online/serpapi";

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
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
