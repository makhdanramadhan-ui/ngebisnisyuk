import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import { searchNominatim } from "@/lib/osm";

const GeocodeQuerySchema = z.object({
  q: z.string().trim().min(2, "Kata kunci minimal 2 karakter").max(120),
  limit: z.coerce.number().int().min(1).max(10).default(5),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = GeocodeQuerySchema.parse({
      q: searchParams.get("q") ?? "",
      limit: searchParams.get("limit") ?? 5,
    });

    const results = await searchNominatim(parsed.q, parsed.limit);
    return NextResponse.json({ results });
  } catch (error) {
    return handleApiError(error);
  }
}
