"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { loginUser, registerUser, sanitizeNextPath } from "@/lib/auth/client";
import { ApiClientError } from "@/lib/client/api";

const LoginSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter"),
});

const RegisterSchema = LoginSchema.extend({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(80, "Nama maksimal 80 karakter"),
});

type LoginFormValues = z.infer<typeof LoginSchema>;
type RegisterFormValues = z.infer<typeof RegisterSchema>;

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth: "Proses masuk dengan Google tidak selesai. Silakan coba lagi.",
  google_unavailable:
    "Masuk dengan Google belum tersedia saat ini. Silakan masuk dengan email dan kata sandi.",
};

type AuthFormCardProps = {
  mode: "login" | "register";
};

export function AuthFormCard({ mode }: AuthFormCardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const nextParam = searchParams.get("next");
  const nextPath = sanitizeNextPath(nextParam);
  const nextQuerySuffix = nextParam ? `?next=${encodeURIComponent(nextParam)}` : "";
  const oauthError = OAUTH_ERROR_MESSAGES[searchParams.get("error") ?? ""] ?? null;

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(oauthError);

  const isRegister = mode === "register";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(isRegister ? RegisterSchema : LoginSchema) as never,
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const response = isRegister
        ? await registerUser({
            name: values.name,
            email: values.email,
            password: values.password,
          })
        : await loginUser({
            email: (values as LoginFormValues).email,
            password: (values as LoginFormValues).password,
          });

      queryClient.setQueryData(["auth", "session"], {
        status: "authenticated",
        user: response.user,
      });
      router.push(nextPath);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError("Gagal terhubung ke server autentikasi. Coba lagi beberapa saat.");
      }
      setSubmitting(false);
    }
  });

  return (
    <main className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <div className="mercury-card w-full max-w-[420px] rounded-3xl p-6 sm:p-8">
        <div className="text-center">
          <span className="inline-block rounded-full bg-[#5266EB]/20 px-3 py-1 text-xs font-medium text-[#9CB4E8]">
            {isRegister ? "Siap Membantu Bisnis Impianmu" : "Selamat Datang Kembali"}
          </span>
          <h1 className="mt-3 text-2xl font-medium text-[#F4F5F9]">
            {isRegister ? "Buat akun Ngebisnisyuk!" : "Masuk ke Ngebisnisyuk!"}
          </h1>
          <p className="mt-1.5 text-sm text-[#C3C3CC]">
            {isRegister
              ? "Mulai rancang bisnis Anda—simpan rencana lokasi, simulasi BEP, dan laporan PDF."
              : "Lanjutkan perencanaan bisnis dan buka laporan Anda."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          {isRegister && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#EDEDF3]">
                Nama Lengkap
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                placeholder="Contoh: Budi Santoso"
                {...register("name")}
                className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#272735] px-3.5 text-sm text-[#F4F5F9] placeholder:text-[#C3C3CC]/50 focus-visible:outline-2 focus-visible:outline-[#9CB4E8]"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-[#FC92B4]">{errors.name.message}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#EDEDF3]">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              {...register("email")}
              className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#272735] px-3.5 text-sm text-[#F4F5F9] placeholder:text-[#C3C3CC]/50 focus-visible:outline-2 focus-visible:outline-[#9CB4E8]"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-[#FC92B4]">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#EDEDF3]">
              Kata Sandi
            </label>
            <div className="relative mt-1">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder="Minimal 8 karakter"
                {...register("password")}
                className="h-11 w-full rounded-xl border border-white/15 bg-[#272735] pl-3.5 pr-11 text-sm text-[#F4F5F9] placeholder:text-[#C3C3CC]/50 focus-visible:outline-2 focus-visible:outline-[#9CB4E8]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#C3C3CC] hover:bg-white/10"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-[#FC92B4]">{errors.password.message}</p>
            )}
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FC92B4]/30 bg-[#D03275]/15 p-3 text-xs text-[#FC92B4]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mercury-btn-primary mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-4xl px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9CB4E8] disabled:opacity-65"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{isRegister ? "Membuat Akun..." : "Memeriksa Akun..."}</span>
              </>
            ) : (
              <>
                <span>{isRegister ? "Buat Akun" : "Masuk"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[#C3C3CC]/70" role="separator">
          <span className="h-px flex-1 bg-white/10" />
          <span>atau</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <a
          href={`/api/auth/google?next=${encodeURIComponent(nextPath)}`}
          className="mercury-btn-frosted inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-4xl px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9CB4E8]"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
          <span>{isRegister ? "Daftar dengan Google" : "Masuk dengan Google"}</span>
        </a>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-[#C3C3CC]/75">
          Dengan melanjutkan, Anda menyetujui{" "}
          <Link
            href="/ketentuan"
            className="text-[#9CB4E8] underline-offset-2 hover:text-white hover:underline"
          >
            Syarat &amp; Ketentuan
          </Link>{" "}
          serta{" "}
          <Link
            href="/privasi"
            className="text-[#9CB4E8] underline-offset-2 hover:text-white hover:underline"
          >
            Kebijakan Privasi
          </Link>
          .
        </p>

        <div className="mt-6 border-t border-white/10 pt-5 text-center text-xs text-[#C3C3CC]">
          {isRegister ? (
            <p>
              Sudah punya akun?{" "}
              <Link
                href={`/masuk${nextQuerySuffix}`}
                className="font-medium text-[#9CB4E8] hover:text-white"
              >
                Masuk di sini
              </Link>
            </p>
          ) : (
            <p>
              Belum punya akun?{" "}
              <Link
                href={`/daftar${nextQuerySuffix}`}
                className="font-medium text-[#9CB4E8] hover:text-white"
              >
                Buat akun gratis
              </Link>
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
