import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import {
  createAuthCookieClient,
  formatAuthUser,
  isSameOriginRequest,
  readSupabaseAuthEnv,
} from "@/lib/auth/server";

const RegisterBodySchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80, "Nama maksimal 80 karakter"),
  email: z.string().trim().email("Masukkan alamat email yang valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(72),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
    }

    const body: unknown = await req.json();
    const { name, email, password } = RegisterBodySchema.parse(body);

    const env = readSupabaseAuthEnv();
    if (!env) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }

    const supabase = await createAuthCookieClient(env);
    const callbackUrl = new URL("/auth/callback", req.nextUrl.origin);
    callbackUrl.searchParams.set("next", "/auth/resolve");
    const emailRedirectTo = callbackUrl.toString();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo,
        data: { full_name: name },
      },
    });

    if (error || !data.user) {
      if (error?.status === 429) {
        return NextResponse.json(
          { error: "Terlalu banyak percobaan. Coba lagi beberapa saat." },
          { status: 429 },
        );
      }
      const msg = (error?.message ?? "").toLowerCase();
      if (msg.includes("already registered") || msg.includes("already exists")) {
        return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
      }
      return NextResponse.json({ error: "Pendaftaran tidak dapat diproses." }, { status: 400 });
    }

    return NextResponse.json({ user: formatAuthUser(data.user) }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
