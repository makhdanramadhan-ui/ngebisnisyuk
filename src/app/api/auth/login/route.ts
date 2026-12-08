import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import {
  createAuthCookieClient,
  formatAuthUser,
  isSameOriginRequest,
  readSupabaseAuthEnv,
} from "@/lib/auth/server";

export const dynamic = "force-dynamic";

const LoginBodySchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(72),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
    }

    const body: unknown = await req.json();
    const { email, password } = LoginBodySchema.parse(body);

    const env = readSupabaseAuthEnv();
    if (!env) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }

    const supabase = await createAuthCookieClient(env);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data.user || !data.session) {
      if (error?.status === 429) {
        return NextResponse.json(
          { error: "Terlalu banyak percobaan. Coba lagi beberapa saat." },
          { status: 429 },
        );
      }
      if ((error?.message ?? "").toLowerCase().includes("email not confirmed")) {
        return NextResponse.json({ error: "Email belum diverifikasi." }, { status: 403 });
      }
      return NextResponse.json({ error: "Email atau kata sandi salah." }, { status: 401 });
    }

    return NextResponse.json({ user: formatAuthUser(data.user) });
  } catch (error) {
    return handleApiError(error);
  }
}
