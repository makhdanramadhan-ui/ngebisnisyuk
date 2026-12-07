"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Compass, History, LogOut, Plus, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fetchCurrentSession, logoutUser } from "@/lib/auth/client";

type NavbarProps = {
  variant?: "landing" | "auth" | "dashboard" | "report";
};

export function Navbar({ variant = "landing" }: NavbarProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loggingOut, setLoggingOut] = useState(false);

  const { data: session } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
    enabled: variant !== "auth",
  });

  const user = session?.status === "authenticated" ? session.user : null;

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
    <header className="no-print sticky top-0 z-40 h-[72px] w-full mercury-frosted border-x-0 border-t-0 text-[#1E1E2A]">
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={variant === "dashboard" || variant === "report" ? "/dashboard" : "/"}
          className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5266EB] text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-[17px] font-medium tracking-tight text-[#1E1E2A]">
              Ngebisnisyuk!
            </span>
            <span className="mt-0.5 hidden text-[12px] text-[#535461] sm:inline">
              Bangun bisnis berbasis data
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navigasi utama">
          {variant === "landing" && (
            <>
              <a
                href="#diorama"
                className="hidden rounded-4xl px-3 py-2 text-sm text-[#535461] transition-colors hover:text-[#1E1E2A] md:inline-block"
              >
                Pratinjau 3D
              </a>
              <a
                href="#fitur"
                className="hidden rounded-4xl px-3 py-2 text-sm text-[#535461] transition-colors hover:text-[#1E1E2A] md:inline-block"
              >
                Fitur
              </a>
              <a
                href="#posisi"
                className="hidden rounded-4xl px-3 py-2 text-sm text-[#535461] transition-colors hover:text-[#1E1E2A] md:inline-block"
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
                    className="mercury-btn-frosted inline-flex h-9 items-center rounded-4xl px-4 text-sm font-medium text-[#272735] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB]"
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
                <span>Rencana Baru</span>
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
