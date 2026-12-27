import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthLookupError } from "@/lib/auth/server";
import { MissingSupabaseConfigError } from "@/lib/supabase/server";

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Input tidak valid",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Format JSON tidak valid" }, { status: 400 });
  }

  if (error instanceof MissingSupabaseConfigError) {
    return NextResponse.json(
      {
        error: "Database belum dikonfigurasi",
        code: "SUPABASE_NOT_CONFIGURED",
      },
      { status: 503 },
    );
  }

  if (error instanceof AuthLookupError) {
    return NextResponse.json(
      {
        error: "Gagal memverifikasi sesi autentikasi",
        code: "AUTH_UNAVAILABLE",
      },
      { status: 503 },
    );
  }

  console.error("Unhandled API error", error);
  return NextResponse.json(
    { error: "Terjadi kesalahan pada server. Silakan coba lagi." },
    { status: 500 },
  );
}
