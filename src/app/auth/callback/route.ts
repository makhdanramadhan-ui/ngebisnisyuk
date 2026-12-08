import { NextResponse, type NextRequest } from "next/server";
import { createAuthCookieClient, readSupabaseAuthEnv, safeNextPath } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const next = safeNextPath(req.nextUrl.searchParams.get("next"), "/dashboard");

  if (!code) {
    return NextResponse.redirect(new URL("/masuk?error=oauth", origin), 302);
  }

  const env = readSupabaseAuthEnv();
  if (!env) {
    return NextResponse.redirect(new URL("/masuk?error=oauth", origin), 302);
  }

  const supabase = await createAuthCookieClient(env);
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(new URL("/masuk?error=oauth", origin), 302);
  }

  return NextResponse.redirect(new URL(next, origin), 302);
}
