import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { safeEqual } from "@/lib/security/safeEqual";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") ?? "";

  if (!secret || !safeEqual(authHeader, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();

    const { error: pingError } = await supabase.from("reports").select("id").limit(1);
    if (pingError) {
      throw new Error(`Supabase ping failed: ${pingError.message}`);
    }

    const { data: deletedRows, error: deleteError } = await supabase
      .from("overpass_cache")
      .delete()
      .lt("expires_at", nowIso)
      .select("key");

    if (deleteError) {
      throw new Error(`Failed to purge expired cache: ${deleteError.message}`);
    }

    return NextResponse.json({
      ok: true,
      deletedExpiredCache: deletedRows?.length ?? 0,
      timestamp: nowIso,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
