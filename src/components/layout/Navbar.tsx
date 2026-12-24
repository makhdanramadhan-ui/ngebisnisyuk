"use client";

import dynamic from "next/dynamic";
import { ArrowLeft, LayoutDashboard, Layers, LogOut, Menu, Plus, User, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState, ViewTransition, type MouseEvent } from "react";
import { logoutUser } from "@/lib/auth/client";
import { setAuthSession, useAuthSession } from "@/lib/client/authSession";
import { tx, useLocale } from "@/lib/client/locale";
import { consumePendingSection, scrollToSection } from "@/lib/client/scroll";
import { LocaleToggle } from "./LocaleToggle";
import { ThemeToggle } from "./ThemeToggle";

const PlanSwitcher = dynamic(
  () => import("@/components/dashboard/PlanSwitcher").then((module) => module.PlanSwitcher),
  { ssr: false, loading: () => <PlanSwitcherSkeleton /> },
);

function PlanSwitcherSkeleton() {
  return (
    <span className="inline-flex h-9 w-[180px] animate-pulse items-center gap-2 rounded-4xl border border-line/10 bg-raised px-3.5">
      <Layers className="h-4 w-4 text-muted" aria-hidden="true" />
      <span className="h-3 w-24 rounded-full bg-line/10" />
    </span>
  );
}

type NavbarProps = {
  variant?: "landing" | "auth" | "planning" | "dashboard" | "report";
};

function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

function handleSectionClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
  if (isModifiedClick(event)) return;
  if (scrollToSection(id)) event.preventDefault();
}

export function Navbar({ variant = "landing" }: NavbarProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const [loggingOut, setLoggingOut] = useState(false);
  const [overHero, setOverHero] = useState(variant === "landing");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const session = useAuthSession({ enabled: variant !== "auth" });

  const user = session?.status === "authenticated" ? session.user : null;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logoutUser();
    } catch {
      // Ignore logout errors if backend auth is not deployed yet
    } finally {
      setAuthSession({ status: "unauthenticated", user: null });
      setLoggingOut(false);
      setMobileMenuOpen(false);
      router.push("/");
    }
  }

  return (
    <ViewTransition name="site-header">
      <header
        data-over-hero={overHero || undefined}
        data-variant={variant}
        className="site-navbar no-print sticky top-0 z-40 w-full mercury-frosted border-x-0 border-t-0 text-strong"
      >
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
          <Link
            prefetch={false}
            href="/"
            className="group flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full shadow-sm transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10">
              <Image
                src="/images/logo-ngebisnisyuk.png"
                alt={tx(locale, "Logo Ngebisnisyuk!", "Ngebisnisyuk! logo")}
                width={40}
                height={40}
                loading="eager"
                className="h-full w-full object-cover"
              />
            </span>
            <div
              className={
                variant === "dashboard" || variant === "report"
                  ? "hidden min-w-0 flex-col leading-none sm:flex"
                  : "flex min-w-0 flex-col leading-none"
              }
            >
              <span className="truncate text-[16px] font-medium tracking-tight text-strong sm:text-[17px]">
                Ngebisnisyuk!
              </span>
              <span className="mt-0.5 hidden text-[12px] text-muted sm:inline">
                {tx(locale, "Siap Membantu Bisnis Impianmu", "Ready to Build Your Dream Business")}
              </span>
            </div>
          </Link>

          <nav
            className="flex shrink-0 items-center gap-1.5 sm:gap-2.5"
            aria-label={tx(locale, "Navigasi utama", "Main navigation")}
          >
            {variant === "landing" && (
              <>
                <a
                  href="#fitur"
                  onClick={(event) => handleSectionClick(event, "fitur")}
                  className="hidden rounded-4xl px-3 py-2 text-sm text-muted transition-colors hover:text-strong md:inline-block"
                >
                  {tx(locale, "Fitur", "Features")}
                </a>
                <a
                  href="#testimoni"
                  onClick={(event) => handleSectionClick(event, "testimoni")}
                  className="hidden rounded-4xl px-3 py-2 text-sm text-muted transition-colors hover:text-strong md:inline-block"
                >
                  {tx(locale, "Apa Kata Mereka", "Testimonials")}
                </a>
                <a
                  href="#faq"
                  onClick={(event) => handleSectionClick(event, "faq")}
                  className="hidden rounded-4xl px-3 py-2 text-sm text-muted transition-colors hover:text-strong md:inline-block"
                >
                  FAQ
                </a>
              </>
            )}

            <ThemeToggle />
            <LocaleToggle />

            {variant === "landing" && (
              <>
                {user ? (
                  <Link
                    prefetch={false}
                    href="/dashboard"
                    className="mercury-btn-primary hidden h-9 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:inline-flex"
                  >
                    <span>{tx(locale, "Buka Dashboard", "Open Dashboard")}</span>
                  </Link>
                ) : (
                  <>
                    <Link
                      prefetch={false}
                      href="/masuk"
                      className="mercury-btn-frosted hidden h-9 items-center rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:inline-flex"
                    >
                      {tx(locale, "Masuk", "Sign In")}
                    </Link>
                    <Link
                      prefetch={false}
                      href="/daftar"
                      className="mercury-btn-primary hidden h-9 items-center rounded-4xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:inline-flex"
                    >
                      {tx(locale, "Buat Akun", "Create Account")}
                    </Link>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-expanded={mobileMenuOpen}
                  aria-label={tx(locale, "Buka menu navigasi", "Toggle navigation menu")}
                  className="mercury-btn-frosted inline-flex h-9 w-9 items-center justify-center rounded-4xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft md:hidden"
                >
                  {mobileMenuOpen ? (
                    <X className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Menu className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </>
            )}

            {variant === "auth" && (
              <Link
                prefetch={false}
                href="/"
                className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:px-3.5"
              >
                <ArrowLeft className="h-4 w-4 text-muted" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">{tx(locale, "Beranda", "Home")}</span>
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
                  prefetch={false}
                  href="/dashboard"
                  aria-label={tx(locale, "Dashboard", "Dashboard")}
                  className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:px-3.5"
                >
                  <LayoutDashboard className="h-4 w-4 text-accent-soft" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Dashboard</span>
                </Link>
                {user && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-label={tx(locale, "Keluar", "Sign Out")}
                    title={tx(locale, "Keluar", "Sign Out")}
                    className="mercury-btn-frosted inline-flex h-9 w-9 items-center justify-center rounded-4xl text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft disabled:opacity-60 sm:w-auto sm:gap-1.5 sm:px-3"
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
                      prefetch={false}
                      href="/planning"
                      aria-label={tx(locale, "Rencana Baru", "New Plan")}
                      className="mercury-btn-primary inline-flex h-9 w-9 items-center justify-center rounded-4xl text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto sm:gap-1.5 sm:px-4"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only sm:not-sr-only">
                        {tx(locale, "Rencana Baru", "New Plan")}
                      </span>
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
                    aria-label={tx(locale, "Keluar", "Sign Out")}
                    title={tx(locale, "Keluar", "Sign Out")}
                    className="mercury-btn-frosted inline-flex h-9 w-9 items-center justify-center rounded-4xl text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft disabled:opacity-60 sm:w-auto sm:gap-1.5 sm:px-3"
                  >
                    <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                  </button>
                )}
              </>
            )}

            {variant === "report" && (
              <>
                <Link
                  prefetch={false}
                  href="/dashboard"
                  aria-label={tx(locale, "Dashboard", "Dashboard")}
                  className="mercury-btn-frosted inline-flex h-9 w-9 items-center justify-center rounded-4xl text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto sm:gap-1.5 sm:px-3.5"
                >
                  <ArrowLeft className="h-4 w-4 text-muted" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Dashboard</span>
                </Link>
                <Link
                  prefetch={false}
                  href="/planning"
                  aria-label={tx(locale, "Rencana Baru", "New Plan")}
                  className="mercury-btn-primary inline-flex h-9 w-9 items-center justify-center rounded-4xl text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto sm:gap-1.5 sm:px-4"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">
                    {tx(locale, "Rencana Baru", "New Plan")}
                  </span>
                </Link>
                {user && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-label={tx(locale, "Keluar", "Sign Out")}
                    title={tx(locale, "Keluar", "Sign Out")}
                    className="mercury-btn-frosted inline-flex h-9 w-9 items-center justify-center rounded-4xl text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft disabled:opacity-60 sm:w-auto sm:gap-1.5 sm:px-3"
                  >
                    <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </nav>
        </div>

        {variant === "landing" && mobileMenuOpen && (
          <div className="border-t border-line/10 bg-surface/95 px-4 py-3 backdrop-blur-2xl md:hidden">
            <div className="flex flex-col gap-1.5">
              <a
                href="#fitur"
                onClick={(event) => {
                  handleSectionClick(event, "fitur");
                  setMobileMenuOpen(false);
                }}
                className="rounded-xl px-3 py-2 text-sm text-body hover:bg-line/8 hover:text-strong"
              >
                {tx(locale, "Fitur", "Features")}
              </a>
              <a
                href="#testimoni"
                onClick={(event) => {
                  handleSectionClick(event, "testimoni");
                  setMobileMenuOpen(false);
                }}
                className="rounded-xl px-3 py-2 text-sm text-body hover:bg-line/8 hover:text-strong"
              >
                {tx(locale, "Apa Kata Mereka", "Testimonials")}
              </a>
              <a
                href="#faq"
                onClick={(event) => {
                  handleSectionClick(event, "faq");
                  setMobileMenuOpen(false);
                }}
                className="rounded-xl px-3 py-2 text-sm text-body hover:bg-line/8 hover:text-strong"
              >
                FAQ
              </a>
              <div className="mt-2 flex flex-wrap gap-2 border-t border-line/10 pt-2.5 sm:hidden">
                {user ? (
                  <Link
                    prefetch={false}
                    href="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mercury-btn-primary inline-flex h-9 flex-1 items-center justify-center rounded-4xl px-4 text-sm font-medium"
                  >
                    {tx(locale, "Buka Dashboard", "Open Dashboard")}
                  </Link>
                ) : (
                  <>
                    <Link
                      prefetch={false}
                      href="/masuk"
                      onClick={() => setMobileMenuOpen(false)}
                      className="mercury-btn-frosted inline-flex h-9 flex-1 items-center justify-center rounded-4xl px-4 text-sm font-medium"
                    >
                      {tx(locale, "Masuk", "Sign In")}
                    </Link>
                    <Link
                      prefetch={false}
                      href="/daftar"
                      onClick={() => setMobileMenuOpen(false)}
                      className="mercury-btn-primary inline-flex h-9 flex-1 items-center justify-center rounded-4xl px-4 text-sm font-medium"
                    >
                      {tx(locale, "Buat Akun", "Create Account")}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    </ViewTransition>
  );
}
