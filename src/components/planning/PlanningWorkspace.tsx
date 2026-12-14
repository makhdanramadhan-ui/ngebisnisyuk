"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LogOut, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LocaleToggle } from "@/components/layout/LocaleToggle";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { PlannerSearchDialog } from "@/components/planning/PlannerSearchDialog";
import { fetchCurrentSession, logoutUser } from "@/lib/auth/client";
import { useDraftStatus } from "@/lib/client/drafts";
import { cn } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";

export type PlanningMode = "offline" | "online";

type PlanningWorkspaceProps = {
  mode: PlanningMode;
  children: ReactNode;
};

type PlanningHeaderProps = {
  title: string;
  titleEn?: string;
};

export function PlanningWorkspace({ mode, children }: PlanningWorkspaceProps) {
  return (
    <div className="planning-canvas relative min-h-screen overflow-x-clip text-body">
      <PlanningGlow />
      <PlanningTopBar mode={mode} />
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col px-3 pb-10 pt-5 sm:px-6 lg:px-8">
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

export function PlanningHeader({ title, titleEn }: PlanningHeaderProps) {
  const { locale } = useLocale();
  return (
    <div className="mb-4">
      <h1 className="text-balance text-2xl font-medium tracking-[-0.02em] text-strong sm:text-[28px]">
        {tx(locale, title, titleEn ?? title)}
      </h1>
    </div>
  );
}

export function PlanningPanel({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-[24px] border border-line/10 bg-surface/75 shadow-[0_20px_60px_rgba(0,0,0,0.16)] backdrop-blur-2xl sm:rounded-[26px]",
        className,
      )}
    >
      {children}
    </section>
  );
}

function PlanningTopBar({ mode }: { mode: PlanningMode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { locale } = useLocale();
  const [loggingOut, setLoggingOut] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const draftState = useDraftStatus();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const { data: session } = useQuery({
    queryKey: ["auth", "session"],
    queryFn: fetchCurrentSession,
    staleTime: 30_000,
    retry: false,
  });

  const user = session?.status === "authenticated" ? session.user : null;
  const initial = user?.name?.trim().charAt(0).toUpperCase() || "N";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logoutUser();
    } catch {
      // Keep logout usable as a local action when the auth backend is unavailable.
    } finally {
      queryClient.setQueryData(["auth", "session"], { status: "unauthenticated", user: null });
      setLoggingOut(false);
      router.push("/");
    }
  }

  return (
    <header className="sticky top-0 z-30 w-full border-b border-line/10 bg-surface/85 backdrop-blur-2xl">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-2 px-3 sm:px-6 lg:px-8">
        <Link
          href="/planning"
          aria-label={tx(
            locale,
            "Kembali ke semua mode perencanaan",
            "Back to all planning modes",
          )}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line/10 bg-line/[0.05] text-muted transition-colors hover:bg-line/10 hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>

        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-line/10">
            <Image
              src="/images/logo-ngebisnisyuk.png"
              alt={tx(locale, "Logo Ngebisnisyuk!", "Ngebisnisyuk! logo")}
              width={36}
              height={36}
              priority
              className="h-full w-full object-cover"
            />
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-sm font-medium text-strong">Ngebisnisyuk!</span>
            <span className="truncate text-[10px] text-muted">
              {tx(locale, "Rencana usaha", "Business plan")}
            </span>
          </span>
        </Link>

        <span className="hidden h-6 w-px bg-line/10 md:block" aria-hidden="true" />

        <nav
          aria-label="Breadcrumb"
          className="hidden min-w-0 items-center gap-1.5 text-xs text-muted md:flex"
        >
          <Link href="/planning" className="transition-colors hover:text-strong">
            {tx(locale, "Perencanaan", "Planning")}
          </Link>
          <span className="text-line/30" aria-hidden="true">
            &rsaquo;
          </span>
          <span className="font-medium capitalize text-strong">{mode}</span>
        </nav>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={
            mode === "offline"
              ? tx(locale, "Cari lokasi, kategori, atau bantuan", "Search location, category, or help")
              : tx(locale, "Cari niche, produk, atau bantuan", "Search niche, product, or help")
          }
          className="mx-auto hidden h-9 max-w-[420px] flex-1 items-center gap-2 rounded-full border border-line/10 bg-line/[0.04] px-3.5 text-xs text-muted transition-colors hover:bg-line/[0.07] hover:text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft xl:flex"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {mode === "offline"
              ? tx(locale, "Cari lokasi, kategori, atau bantuan...", "Search location, category, or help...")
              : tx(locale, "Cari niche, produk, atau bantuan...", "Search niche, product, or help...")}
          </span>
          <span className="ml-auto rounded-md border border-line/10 px-1.5 py-0.5 font-mono text-[9px] text-faint">
            ⌘K
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={tx(locale, "Cari cepat (Ctrl+K)", "Quick search (Ctrl+K)")}
          className="ml-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line/10 bg-line/[0.05] text-muted transition-colors hover:bg-line/10 hover:text-strong xl:hidden"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>

        <span
          title={
            draftState.savedAt
              ? tx(
                  locale,
                  `Terakhir disimpan ${new Date(draftState.savedAt).toLocaleTimeString("id-ID")}`,
                  `Last saved ${new Date(draftState.savedAt).toLocaleTimeString("en-US")}`,
                )
              : undefined
          }
          className={cn(
            "hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-medium md:inline-flex",
            draftState.status === "saved" &&
              "border-success/15 bg-success/10 text-success",
            draftState.status === "saving" &&
              "border-warning/20 bg-warning/10 text-warning",
            draftState.status === "error" &&
              "border-danger/20 bg-danger/10 text-danger",
            draftState.status === "idle" &&
              "border-line/15 bg-line/[0.05] text-muted",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              draftState.status === "saved" && "bg-success",
              draftState.status === "saving" && "animate-pulse bg-warning",
              draftState.status === "error" && "bg-danger",
              draftState.status === "idle" && "bg-muted",
            )}
            aria-hidden="true"
          />
          {draftState.status === "saving" && tx(locale, "Menyimpan draft...", "Saving draft...")}
          {draftState.status === "saved" && tx(locale, "Draft tersimpan", "Draft saved")}
          {draftState.status === "error" && tx(locale, "Gagal simpan draft", "Draft save failed")}
          {draftState.status === "idle" && tx(locale, "Draft siap", "Draft ready")}
        </span>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <LocaleToggle />
        </div>

        {user && (
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label={tx(locale, "Keluar", "Sign Out")}
            title={tx(locale, "Keluar", "Sign Out")}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-line/10 bg-line/[0.05] text-muted transition-colors hover:bg-line/10 hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft disabled:opacity-40 sm:inline-flex"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <Link
          href="/dashboard"
          aria-label={
            user
              ? tx(locale, `Buka dashboard ${user.name}`, `Open ${user.name}'s dashboard`)
              : tx(locale, "Buka dashboard", "Open dashboard")
          }
          title={
            user
              ? tx(locale, `Buka dashboard ${user.name}`, `Open ${user.name}'s dashboard`)
              : tx(locale, "Buka dashboard", "Open dashboard")
          }
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line/15 bg-line/[0.06] text-xs font-semibold text-strong transition-colors hover:bg-line/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
        >
          {user?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatar_url}
              alt=""
              width={36}
              height={36}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <span>{initial}</span>
          )}
        </Link>
      </div>
      <PlannerSearchDialog mode={mode} open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

function PlanningGlow() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div
        className="absolute -left-44 -top-56 h-[760px] w-[760px] rounded-full blur-[110px]"
        style={{
          background: "radial-gradient(circle, rgba(82,102,235,0.22) 0%, rgba(82,102,235,0) 68%)",
        }}
      />
      <div
        className="absolute -right-36 -top-64 h-[620px] w-[880px] rounded-full blur-[120px]"
        style={{
          background: "radial-gradient(circle, rgba(252,155,111,0.10) 0%, rgba(252,155,111,0) 70%)",
        }}
      />
      <div
        className="absolute -bottom-72 right-[-12%] h-[720px] w-[720px] rounded-full blur-[120px]"
        style={{
          background: "radial-gradient(circle, rgba(119,190,207,0.14) 0%, rgba(119,190,207,0) 70%)",
        }}
      />
    </div>
  );
}
