"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  Search,
  ShoppingBag,
  Store,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { fetchCurrentSession, logoutUser } from "@/lib/auth/client";
import { cn } from "@/lib/client/format";

export type PlanningMode = "offline" | "online";

type PlanningWorkspaceProps = {
  mode: PlanningMode;
  children: ReactNode;
};

type PlanningHeaderProps = {
  mode: PlanningMode;
  eyebrow: string;
  title: string;
  description: string;
};

type DockItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  mode?: PlanningMode;
};

const DOCK_ITEMS: DockItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/planning/offline", label: "Bisnis offline", icon: Store, mode: "offline" },
  { href: "/planning/online", label: "Bisnis online", icon: ShoppingBag, mode: "online" },
  { href: "/planning", label: "Semua mode", icon: Compass },
  { href: "/", label: "Beranda", icon: Home },
];

export function PlanningWorkspace({ mode, children }: PlanningWorkspaceProps) {
  return (
    <div className="planning-canvas relative min-h-screen overflow-x-clip text-body">
      <PlanningGlow />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-3 pb-28 pt-3 sm:px-5 sm:pt-4 lg:px-6">
        <PlanningTopBar mode={mode} />
        <div className="mt-3 grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[64px_minmax(0,1fr)]">
          <PlanningDock mode={mode} />
          <main className="min-w-0">{children}</main>
        </div>
      </div>
      <PlanningBottomDock mode={mode} />
    </div>
  );
}

export function PlanningHeader({ mode, eyebrow, title, description }: PlanningHeaderProps) {
  return (
    <div className="mb-4 flex flex-col gap-4 lg:mb-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="max-w-[680px]">
        <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-accent-soft" aria-hidden="true" />
          {eyebrow}
        </span>
        <h1 className="mt-3 text-balance text-2xl font-[480] tracking-[-0.02em] text-strong sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1.5 max-w-[64ch] text-sm leading-relaxed text-muted">{description}</p>
      </div>
      <ModeSwitch mode={mode} />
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
  const [loggingOut, setLoggingOut] = useState(false);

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
    <header className="rounded-[22px] border border-line/10 bg-surface/70 p-2 shadow-[0_16px_50px_rgba(0,0,0,0.16)] backdrop-blur-2xl">
      <div className="flex h-12 items-center gap-2">
        <Link
          href="/planning"
          aria-label="Kembali ke semua mode perencanaan"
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
              alt="Logo Ngebisnisyuk!"
              width={36}
              height={36}
              priority
              className="h-full w-full object-cover"
            />
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-sm font-medium text-strong">Ngebisnisyuk!</span>
            <span className="truncate text-[10px] text-muted">Rencana usaha</span>
          </span>
        </Link>

        <span className="hidden h-6 w-px bg-line/10 md:block" aria-hidden="true" />

        <nav
          aria-label="Breadcrumb"
          className="hidden min-w-0 items-center gap-1.5 text-xs text-muted md:flex"
        >
          <Link href="/planning" className="transition-colors hover:text-strong">
            Perencanaan
          </Link>
          <span className="text-line/30" aria-hidden="true">
            /
          </span>
          <span className="font-medium capitalize text-strong">{mode}</span>
        </nav>

        <Link
          href="/dashboard"
          className="mx-auto hidden h-9 max-w-[420px] flex-1 items-center gap-2 rounded-full border border-line/10 bg-line/[0.04] px-3.5 text-xs text-muted transition-colors hover:bg-line/[0.07] hover:text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft xl:flex"
        >
          <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Cari laporan atau buka dashboard</span>
          <span className="ml-auto rounded-md border border-line/10 px-1.5 py-0.5 font-mono text-[9px] text-faint">
            D
          </span>
        </Link>

        <span className="ml-auto hidden items-center gap-1.5 rounded-full border border-success/15 bg-success/10 px-3 py-1.5 text-[10px] font-medium text-success md:inline-flex xl:ml-0">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
          Draft lokal aktif
        </span>

        <ThemeToggle />

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut || !user}
          aria-label="Keluar"
          title="Keluar"
          className="hidden h-9 w-9 items-center justify-center rounded-full border border-line/10 bg-line/[0.05] text-muted transition-colors hover:bg-line/10 hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft disabled:opacity-40 sm:inline-flex"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>

        <Link
          href="/dashboard"
          aria-label={user ? `Buka dashboard ${user.name}` : "Buka dashboard"}
          title={user ? `Buka dashboard ${user.name}` : "Buka dashboard"}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-xs font-semibold text-white ring-1 ring-line/10 transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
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
    </header>
  );
}

function PlanningDock({ mode }: { mode: PlanningMode }) {
  return (
    <aside className="sticky top-4 hidden h-[552px] w-16 flex-col items-center rounded-[22px] border border-line/10 bg-surface/70 py-4 shadow-[0_18px_50px_rgba(0,0,0,0.16)] backdrop-blur-2xl lg:flex">
      {DOCK_ITEMS.map((item, index) => {
        const Icon = item.icon;
        const active = item.mode === mode;
        return (
          <div key={item.href} className={cn(index === 3 && "mt-2")}>
            {index === 3 && (
              <span className="mx-auto mb-2 block h-px w-8 bg-line/10" aria-hidden="true" />
            )}
            <Link
              href={item.href}
              aria-label={item.label}
              title={item.label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "mb-1.5 flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                active
                  ? "bg-accent text-white shadow-[0_8px_22px_rgba(82,102,235,0.35)]"
                  : "text-muted hover:bg-line/[0.07] hover:text-strong",
              )}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>
          </div>
        );
      })}

      <div className="mt-auto">
        <span className="block h-px w-8 bg-line/10" aria-hidden="true" />
        <div className="mt-4 flex h-10 w-10 items-center justify-center rounded-xl border border-line/10 bg-line/[0.04] text-[10px] font-semibold text-muted">
          v1
        </div>
      </div>
    </aside>
  );
}

function PlanningBottomDock({ mode }: { mode: PlanningMode }) {
  return (
    <nav
      aria-label="Pilih mode perencanaan"
      className="fixed bottom-3 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-[400px] -translate-x-1/2 gap-1 rounded-[26px] border border-line/10 bg-surface/85 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-2xl sm:bottom-4"
    >
      <ModeDockLink href="/planning/offline" active={mode === "offline"}>
        <Store className="h-4 w-4" aria-hidden="true" />
        <span>Offline</span>
      </ModeDockLink>
      <ModeDockLink href="/planning/online" active={mode === "online"}>
        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        <span>Online</span>
      </ModeDockLink>
    </nav>
  );
}

function ModeDockLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[20px] text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
        active ? "bg-accent text-white" : "text-muted hover:bg-line/[0.06] hover:text-strong",
      )}
    >
      {children}
    </Link>
  );
}

function ModeSwitch({ mode }: { mode: PlanningMode }) {
  return (
    <div className="inline-flex w-full rounded-[22px] border border-line/10 bg-surface/70 p-1 shadow-[0_14px_34px_rgba(0,0,0,0.12)] backdrop-blur-xl sm:w-auto">
      <ModeSwitchLink href="/planning/offline" active={mode === "offline"}>
        <Store className="h-3.5 w-3.5" aria-hidden="true" />
        Offline
      </ModeSwitchLink>
      <ModeSwitchLink href="/planning/online" active={mode === "online"}>
        <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
        Online
      </ModeSwitchLink>
    </div>
  );
}

function ModeSwitchLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[18px] px-4 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft sm:flex-none",
        active ? "bg-accent text-white" : "text-muted hover:bg-line/[0.06] hover:text-strong",
      )}
    >
      {children}
    </Link>
  );
}

function PlanningGlow() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div
        className="absolute -left-44 -top-56 h-[760px] w-[760px] rounded-full blur-[110px]"
        style={{
          background: "radial-gradient(circle, rgba(82,102,235,0.24) 0%, rgba(82,102,235,0) 68%)",
        }}
      />
      <div
        className="absolute -right-36 -top-64 h-[620px] w-[880px] rounded-full blur-[120px]"
        style={{
          background: "radial-gradient(circle, rgba(252,155,111,0.12) 0%, rgba(252,155,111,0) 70%)",
        }}
      />
      <div
        className="absolute -bottom-72 right-[-12%] h-[720px] w-[720px] rounded-full blur-[120px]"
        style={{
          background: "radial-gradient(circle, rgba(119,190,207,0.16) 0%, rgba(119,190,207,0) 70%)",
        }}
      />
    </div>
  );
}
