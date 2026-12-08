import { NextResponse, type NextRequest } from "next/server";
import { createAuthCookieClient, readSupabaseAuthEnv, safeNextPath } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

function isProviderUnavailable(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();
  return (
    code === "validation_failed" ||
    code.includes("provider") ||
    message.includes("provider is not enabled") ||
    message.includes("unsupported provider") ||
    message.includes("missing oauth") ||
    message.includes("provider is not supported")
  );
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const env = readSupabaseAuthEnv();
  if (!env) {
    return NextResponse.redirect(
      new URL("/masuk?error=google_unavailable", req.nextUrl.origin),
      302,
    );
  }

  const next = safeNextPath(req.nextUrl.searchParams.get("next"), "/dashboard");
  const supabase = await createAuthCookieClient(env);
  const redirectTo = new URL("/auth/callback", req.nextUrl.origin);
  redirectTo.searchParams.set("next", next);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: redirectTo.toString(),
      skipBrowserRedirect: true,
    },
  });

  if (error || !data.url) {
    if (isProviderUnavailable(error)) {
      return NextResponse.redirect(
        new URL("/masuk?error=google_unavailable", req.nextUrl.origin),
        302,
      );
    }
    return NextResponse.redirect(new URL("/masuk?error=oauth", req.nextUrl.origin), 302);
  }

  return NextResponse.redirect(data.url, 302);
}
