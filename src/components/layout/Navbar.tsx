"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Compass, History, LogOut, Plus, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchCurrentSession, logoutUser } from "@/lib/auth/client";
import { cn } from "@/lib/client/format";

type NavbarProps = {
  variant?: "landing" | "auth" | "dashboard" | "report";
};

export function Navbar({ variant = "landing" }: NavbarProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loggingOut, setLoggingOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const { data: session } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
    enabled: variant !== "auth",
  });

  useEffect(() => {
    if (variant !== "landing") return;
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [variant]);

  const user = session?.status === "authenticated" ? session.user : null;
  const isHeroOverlay = variant === "landing" && !scrolled;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logoutUser();
    } catch {
      // Ignore logout errors if backend auth is not deployed yet
    } finally {
      queryClient.setQueryData(["auth", "session"], { status: "unauthenticated", user: null });
      setLoggingOut(false);
      router.push("/");
    }
  }

  return (
    <header
      className={cn(
        "no-print z-40 h-[72px] w-full transition-all duration-300",
        variant === "landing" ? "fixed left-0 right-0 top-0" : "sticky top-0",
        isHeroOverlay
          ? "border-b border-white/10 bg-transparent text-white"
          : "mercury-frosted border-x-0 border-t-0 text-[#1E1E2A]",
      )}
    >
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={variant === "dashboard" || variant === "report" ? "/dashboard" : "/"}
          className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
        >
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-transform duration-200 group-hover:scale-105",
              isHeroOverlay
                ? "border border-white/25 bg-white/15 text-white backdrop-blur-md"
                : "bg-[#5266EB] text-white",
            )}
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col leading-none">
            <span
              className={cn(
                "text-[17px] font-medium tracking-tight transition-colors",
                isHeroOverlay ? "text-white" : "text-[#1E1E2A]",
              )}
            >
              Ngebisnisyuk!
            </span>
            <span
              className={cn(
                "mt-0.5 hidden text-[12px] transition-colors sm:inline",
                isHeroOverlay ? "text-white/75" : "text-[#535461]",
              )}
            >
              Cek persaingan sebelum buka usaha
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navigasi utama">
          {variant === "landing" && (
            <>
              <a
                href="#diorama"
                className={cn(
                  "hidden rounded-4xl px-3 py-2 text-sm transition-colors md:inline-block",
                  isHeroOverlay
                    ? "text-white/85 hover:text-white"
                    : "text-[#535461] hover:text-[#1E1E2A]",
                )}
              >
                Pratinjau 3D
              </a>
              <a
                href="#fitur"
                className={cn(
                  "hidden rounded-4xl px-3 py-2 text-sm transition-colors md:inline-block",
                  isHeroOverlay
                    ? "text-white/85 hover:text-white"
                    : "text-[#535461] hover:text-[#1E1E2A]",
                )}
              >
                Fitur
              </a>
              <a
                href="#posisi"
                className={cn(
                  "hidden rounded-4xl px-3 py-2 text-sm transition-colors md:inline-block",
                  isHeroOverlay
                    ? "text-white/85 hover:text-white"
                    : "text-[#535461] hover:text-[#1E1E2A]",
                )}
              >
                Perbandingan
              </a>

              {user ? (
                <Link
                  href="/dashboard"
                  className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
                >
                  <span>Buka Dashboard</span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/masuk"
                    className={cn(
                      "inline-flex h-9 items-center rounded-4xl px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]",
                      isHeroOverlay
                        ? "border border-white/25 bg-white/12 text-white backdrop-blur-[20px] hover:bg-white/20"
                        : "mercury-btn-frosted text-[#272735]",
                    )}
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/daftar"
                    className="mercury-btn-primary inline-flex h-9 items-center rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
                  >
                    Buat Akun
                  </Link>
                </>
              )}
            </>
          )}

          {variant === "auth" && (
            <Link
              href="/"
              className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium text-[#272735]"
            >
              <ArrowLeft className="h-4 w-4 text-[#535461]" aria-hidden="true" />
              <span>Beranda</span>
            </Link>
          )}

          {variant === "dashboard" && (
            <>
              <a
                href="#riwayat"
                className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium text-[#272735]"
              >
                <History className="h-4 w-4 text-[#535461]" aria-hidden="true" />
                <span className="hidden sm:inline">Riwayat</span>
              </a>
              {user && (
                <span className="hidden items-center gap-1.5 rounded-full bg-[#F4F5F9] px-3 py-1.5 text-xs font-medium text-[#272735] md:inline-flex">
                  <User className="h-3.5 w-3.5 text-[#5266EB]" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{user.name}</span>
                </span>
              )}
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium text-[#272735] disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4 text-[#535461]" aria-hidden="true" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              )}
            </>
          )}

          {variant === "report" && (
            <>
              <Link
                href="/dashboard#riwayat"
                className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium text-[#272735]"
              >
                <ArrowLeft className="h-4 w-4 text-[#535461]" aria-hidden="true" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <Link
                href="/dashboard"
                className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Analisis Baru</span>
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  aria-label="Keluar"
                  className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3 text-sm font-medium text-[#272735] disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4 text-[#535461]" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
