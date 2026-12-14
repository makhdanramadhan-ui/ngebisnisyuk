"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LayoutDashboard, LogOut, Plus, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState, ViewTransition, type MouseEvent } from "react";
import { PlanSwitcher, PlanSwitcherSkeleton } from "@/components/dashboard/PlanSwitcher";
import { fetchCurrentSession, logoutUser } from "@/lib/auth/client";
import { consumePendingSection, scrollToSection } from "@/lib/client/scroll";
import { ThemeToggle } from "./ThemeToggle";

type NavbarProps = {
  variant?: "landing" | "auth" | "planning" | "dashboard" | "report";
};

function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

/** Scroll halus ke section di halaman yang sama tanpa menambahkan `#id` ke URL. */
function handleSectionClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
  if (isModifiedClick(event)) return;
  if (scrollToSection(id)) event.preventDefault();
}

export function Navbar({ variant = "landing" }: NavbarProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loggingOut, setLoggingOut] = useState(false);
  const [overHero, setOverHero] = useState(variant === "landing");

  useEffect(() => {
    if (variant !== "landing") return;
    return consumePendingSection();
  }, [variant]);

  useEffect(() => {
    if (variant !== "landing") return;
    const sync = () => setOverHero(window.scrollY < 24);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, [variant]);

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
    <ViewTransition name="site-header">
      <header
        data-over-hero={overHero || undefined}
        className="site-navbar no-print sticky top-0 z-40 h-[72px] w-full mercury-frosted border-x-0 border-t-0 text-strong"
      >
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full shadow-sm transition-transform duration-200 group-hover:scale-105">
              <Image
                src="/images/logo-ngebisnisyuk.png"
                alt="Logo Ngebisnisyuk!"
                width={40}
                height={40}
                priority
                className="h-full w-full object-cover"
              />
            </span>
            <div className="flex flex-col leading-none">
              <span className="text-[17px] font-medium tracking-tight text-strong">
                Ngebisnisyuk!
              </span>
              <span className="mt-0.5 hidden text-[12px] text-muted sm:inline">
                Siap Membantu Bisnis Impianmu
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Navigasi utama">
            <ThemeToggle />
            {variant === "landing" && (
              <>
                <a
                  href="#fitur"
                  onClick={(event) => handleSectionClick(event, "fitur")}
                  className="hidden rounded-4xl px-3 py-2 text-sm text-muted transition-colors hover:text-strong md:inline-block"
                >
                  Fitur
                </a>
                <a
                  href="#isi-laporan"
                  onClick={(event) => handleSectionClick(event, "isi-laporan")}
                  className="hidden rounded-4xl px-3 py-2 text-sm text-muted transition-colors hover:text-strong md:inline-block"
                >
                  Isi Laporan
                </a>
                <a
                  href="#faq"
                  onClick={(event) => handleSectionClick(event, "faq")}
                  className="hidden rounded-4xl px-3 py-2 text-sm text-muted transition-colors hover:text-strong md:inline-block"
                >
                  FAQ
                </a>

                {user ? (
                  <Link
                    href="/dashboard"
                    className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
                  >
                    <span>Buka Dashboard</span>
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/masuk"
                      className="mercury-btn-frosted inline-flex h-9 items-center rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
                    >
                      Masuk
                    </Link>
                    <Link
                      href="/daftar"
                      className="mercury-btn-primary inline-flex h-9 items-center rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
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
                className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium"
              >
                <ArrowLeft className="h-4 w-4 text-muted" aria-hidden="true" />
                <span>Beranda</span>
              </Link>
            )}

            {variant === "planning" && (
              <>
                {user && (
                  <span className="hidden items-center gap-1.5 rounded-full border border-line/10 bg-raised px-3 py-1.5 text-xs font-medium text-body md:inline-flex">
                    {user.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.avatar_url}
                        alt=""
                        width={16}
                        height={16}
                        referrerPolicy="no-referrer"
                        className="h-4 w-4 rounded-full object-cover"
                      />
                    ) : (
                      <User className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                    )}
                    <span className="max-w-[140px] truncate">{user.name}</span>
                  </span>
                )}
                <Link
                  href="/dashboard"
                  className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
                >
                  <LayoutDashboard className="h-4 w-4 text-accent-soft" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Dashboard</span>
                </Link>
                {user && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-label="Keluar"
                    className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3 text-sm font-medium disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                  </button>
                )}
              </>
            )}

            {variant === "dashboard" && (
              <>
                {(user || session?.status === "unavailable") && (
                  <>
                    <Suspense fallback={<PlanSwitcherSkeleton />}>
                      <PlanSwitcher />
                    </Suspense>
                    <Link
                      href="/planning"
                      className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only sm:not-sr-only">Rencana Baru</span>
                    </Link>
                  </>
                )}
                {user && (
                  <span className="hidden items-center gap-1.5 rounded-full border border-line/10 bg-raised px-3 py-1.5 text-xs font-medium text-body lg:inline-flex">
                    {user.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.avatar_url}
                        alt=""
                        width={16}
                        height={16}
                        referrerPolicy="no-referrer"
                        className="h-4 w-4 rounded-full object-cover"
                      />
                    ) : (
                      <User className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                    )}
                    <span className="max-w-[140px] truncate">{user.name}</span>
                  </span>
                )}
                {user && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-label="Keluar"
                    className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3 text-sm font-medium disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                  </button>
                )}
              </>
            )}

            {variant === "report" && (
              <>
                <Link
                  href="/dashboard"
                  className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-sm font-medium"
                >
                  <ArrowLeft className="h-4 w-4 text-muted" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Dashboard</span>
                </Link>
                <Link
                  href="/planning"
                  className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-3 text-sm font-medium sm:px-4"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Rencana Baru</span>
                </Link>
                {user && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-label="Keluar"
                    className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3 text-sm font-medium disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </nav>
        </div>
      </header>
    </ViewTransition>
  );
}
