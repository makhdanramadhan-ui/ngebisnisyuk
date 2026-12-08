import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser, isSameOriginRequest } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
  }

  const { supabase } = await getSessionUser();
  if (supabase) {
    await supabase.auth.signOut().catch(() => undefined);
  }

  const response = NextResponse.json({ ok: true });
  for (const cookie of req.cookies.getAll()) {
    if (cookie.name.startsWith("sb-")) {
      response.cookies.delete(cookie.name);
    }
  }
  return response;
}
