"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { loginUser, registerUser, resolvePostLoginPath, sanitizeNextPath } from "@/lib/auth/client";
import { ApiClientError } from "@/lib/client/api";
import { setAuthSession } from "@/lib/client/authSession";
import { tx, useLocale } from "@/lib/client/locale";

type LoginFormValues = { email: string; password: string };
type RegisterFormValues = LoginFormValues & { name: string };

type AuthFormCardProps = {
  mode: "login" | "register";
};

export function AuthFormCard({ mode }: AuthFormCardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useLocale();

  const schema = useMemo(() => {
    const loginSchema = z.object({
      email: z
        .string()
        .trim()
        .email(tx(locale, "Masukkan alamat email yang valid", "Enter a valid email address")),
      password: z
        .string()
        .min(
          8,
          tx(locale, "Kata sandi minimal 8 karakter", "Password must be at least 8 characters"),
        ),
    });
    if (mode === "register") {
      return loginSchema.extend({
        name: z
          .string()
          .trim()
          .min(2, tx(locale, "Nama minimal 2 karakter", "Name must be at least 2 characters"))
          .max(80, tx(locale, "Nama maksimal 80 karakter", "Name must be at most 80 characters")),
      });
    }
    return loginSchema;
  }, [locale, mode]);

  const oauthMessages: Record<string, string> = {
    oauth: tx(
      locale,
      "Proses masuk dengan Google tidak selesai. Silakan coba lagi.",
      "Google sign-in did not complete. Please try again.",
    ),
    google_unavailable: tx(
      locale,
      "Masuk dengan Google belum tersedia saat ini. Silakan masuk dengan email dan kata sandi.",
      "Google sign-in is currently unavailable. Please sign in with email and password.",
    ),
  };

  const nextParam = searchParams.get("next");
  const nextPath = sanitizeNextPath(nextParam);
  const nextQuerySuffix = nextParam ? `?next=${encodeURIComponent(nextParam)}` : "";
  const oauthError = oauthMessages[searchParams.get("error") ?? ""] ?? null;

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(oauthError);

  const isRegister = mode === "register";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(schema) as never,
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

      setAuthSession({ status: "authenticated", user: response.user });
      const target = await resolvePostLoginPath(nextParam);
      router.push(target);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError(
          tx(
            locale,
            "Gagal terhubung ke server autentikasi. Coba lagi beberapa saat.",
            "Failed to connect to the authentication server. Please try again shortly.",
          ),
        );
      }
      setSubmitting(false);
    }
  });

  return (
    <main className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <div className="mercury-card w-full max-w-[420px] rounded-3xl p-6 sm:p-8">
        <div className="text-center">
          <span className="inline-block rounded-full bg-accent/20 px-3 py-1 text-xs font-medium text-accent-soft">
            {isRegister
              ? tx(locale, "Siap Membantu Bisnis Impianmu", "Ready to Build Your Dream Business")
              : tx(locale, "Selamat Datang Kembali", "Welcome Back")}
          </span>
          <h1 className="mt-3 text-2xl font-medium text-strong">
            {isRegister
              ? tx(locale, "Buat akun Ngebisnisyuk!", "Create a Ngebisnisyuk! account")
              : tx(locale, "Masuk ke Ngebisnisyuk!", "Sign in to Ngebisnisyuk!")}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {isRegister
              ? tx(
                  locale,
                  "Mulai rancang bisnis Anda—simpan rencana lokasi, simulasi BEP, dan laporan PDF.",
                  "Start planning your business—save location plans, BEP simulations, and PDF reports.",
                )
              : tx(
                  locale,
                  "Lanjutkan perencanaan bisnis dan buka laporan Anda.",
                  "Continue your business planning and open your saved reports.",
                )}
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          {isRegister && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-body">
                {tx(locale, "Nama Lengkap", "Full Name")}
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                placeholder={tx(locale, "Contoh: Budi Santoso", "e.g. Budi Santoso")}
                {...register("name")}
                className="mt-1 h-11 w-full rounded-xl border border-line/15 bg-raised px-3.5 text-sm text-strong placeholder:text-muted/50 focus-visible:outline-2 focus-visible:outline-accent-soft"
              />
              {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-body">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder={tx(locale, "nama@email.com", "name@email.com")}
              {...register("email")}
              className="mt-1 h-11 w-full rounded-xl border border-line/15 bg-raised px-3.5 text-sm text-strong placeholder:text-muted/50 focus-visible:outline-2 focus-visible:outline-accent-soft"
            />
            {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-body">
              {tx(locale, "Kata Sandi", "Password")}
            </label>
            <div className="relative mt-1">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder={tx(locale, "Minimal 8 karakter", "At least 8 characters")}
                {...register("password")}
                className="h-11 w-full rounded-xl border border-line/15 bg-raised pl-3.5 pr-11 text-sm text-strong placeholder:text-muted/50 focus-visible:outline-2 focus-visible:outline-accent-soft"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? tx(locale, "Sembunyikan kata sandi", "Hide password")
                    : tx(locale, "Tampilkan kata sandi", "Show password")
                }
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-line/10"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-danger">{errors.password.message}</p>
            )}
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-strong/15 p-3 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mercury-btn-primary mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-4xl px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft disabled:opacity-65"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>
                  {isRegister
                    ? tx(locale, "Membuat Akun...", "Creating Account...")
                    : tx(locale, "Memeriksa Akun...", "Signing In...")}
                </span>
              </>
            ) : (
              <>
                <span>
                  {isRegister
                    ? tx(locale, "Buat Akun", "Create Account")
                    : tx(locale, "Masuk", "Sign In")}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-muted/70" role="separator">
          <span className="h-px flex-1 bg-line/10" />
          <span>{tx(locale, "atau", "or")}</span>
          <span className="h-px flex-1 bg-line/10" />
        </div>

        <a
          href={
            nextParam ? `/api/auth/google?next=${encodeURIComponent(nextPath)}` : "/api/auth/google"
          }
          className="mercury-btn-frosted inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-4xl px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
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
          <span>
            {isRegister
              ? tx(locale, "Daftar dengan Google", "Sign up with Google")
              : tx(locale, "Masuk dengan Google", "Sign in with Google")}
          </span>
        </a>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-muted/75">
          {tx(locale, "Dengan melanjutkan, Anda menyetujui ", "By continuing, you agree to our ")}
          <Link
            href="/ketentuan"
            className="text-accent-soft underline-offset-2 hover:text-strong hover:underline"
          >
            {tx(locale, "Syarat & Ketentuan", "Terms & Conditions")}
          </Link>{" "}
          {tx(locale, "serta ", "and ")}
          <Link
            href="/privasi"
            className="text-accent-soft underline-offset-2 hover:text-strong hover:underline"
          >
            {tx(locale, "Kebijakan Privasi", "Privacy Policy")}
          </Link>
          .
        </p>

        <div className="mt-6 border-t border-line/10 pt-5 text-center text-xs text-muted">
          {isRegister ? (
            <p>
              {tx(locale, "Sudah punya akun?", "Already have an account?")}{" "}
              <Link
                href={`/masuk${nextQuerySuffix}`}
                className="font-medium text-accent-soft hover:text-strong"
              >
                {tx(locale, "Masuk di sini", "Sign in here")}
              </Link>
            </p>
          ) : (
            <p>
              {tx(locale, "Belum punya akun?", "Don't have an account?")}{" "}
              <Link
                href={`/daftar${nextQuerySuffix}`}
                className="font-medium text-accent-soft hover:text-strong"
              >
                {tx(locale, "Buat akun gratis", "Create a free account")}
              </Link>
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
