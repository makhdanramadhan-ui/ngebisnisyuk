"use client";

import { ArrowRight, ChevronDown, Layers, Search, Star } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { cn, formatDateId } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import {
  parsePlanParam,
  planHref,
  usePlanOptions,
  type PlanOption,
} from "@/lib/client/planHistory";

function modelLabel(model: PlanOption["model"]): string {
  return model === "offline" ? "Offline" : "Online";
}

export function PlanSwitcher() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useLocale();
  const { plans, isLoading } = usePlanOptions();
  const [open, setOpen] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const [jumpValue, setJumpValue] = useState("");
  const [jumpError, setJumpError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredPlans = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return plans;
    return plans.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q),
    );
  }, [filterQuery, plans]);

  const activeParam = searchParams.get("plan");
  const activePlan = useMemo(() => {
    const parsed = parsePlanParam(activeParam);
    if (parsed) {
      const found = plans.find((plan) => plan.model === parsed.model && plan.id === parsed.id);
      if (found) return found;
    }
    return plans[0] ?? null;
  }, [activeParam, plans]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleJump(e: FormEvent) {
    e.preventDefault();
    const trimmed = jumpValue.trim();
    if (!trimmed) return;

    const parsed = parsePlanParam(trimmed);
    if (parsed) {
      router.push(planHref(parsed));
      setJumpValue("");
      setJumpError(null);
      return;
    }

    if (trimmed.startsWith("/")) {
      router.push(trimmed);
      setJumpValue("");
      setJumpError(null);
      return;
    }

    if (/^[0-9a-f-]{8,}$/i.test(trimmed)) {
      router.push(`/laporan/${trimmed}`);
      setJumpValue("");
      setJumpError(null);
      return;
    }

    setJumpError(
      tx(
        locale,
        "Format: offline:<id>, online:<id>, atau ID laporan Offline.",
        "Format: offline:<id>, online:<id>, or Offline report ID.",
      ),
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="mercury-btn-frosted inline-flex h-9 max-w-[104px] items-center gap-1.5 rounded-4xl px-2.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:max-w-[220px] sm:gap-2 sm:px-3.5 sm:text-sm"
      >
        <Layers className="h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
        <span className="truncate">
          {activePlan
            ? activePlan.title
            : isLoading
              ? tx(locale, "Memuat rencana...", "Loading plans...")
              : tx(locale, "Pilih Rencana", "Select Plan")}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted transition-transform",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-[76px] z-50 overflow-hidden rounded-2xl border border-line/12 bg-surface shadow-[0_24px_64px_-12px_rgba(0,0,0,0.65)] sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[330px] sm:max-w-[calc(100vw-2rem)]">
          <div className="border-b border-line/10 px-2 pb-2 pt-2">
            <div className="mb-2 flex items-center justify-between px-2">
              <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">
                {tx(locale, `Rencana Anda (${plans.length})`, `Your Plans (${plans.length})`)}
              </p>
            </div>
            {plans.length > 3 && (
              <div className="mb-2 px-1">
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder={tx(locale, "Filter rencana...", "Filter plans...")}
                  aria-label={tx(locale, "Filter rencana", "Filter plans")}
                  className="h-8 w-full rounded-lg border border-line/12 bg-raised px-2.5 text-xs text-strong placeholder:text-muted/70 focus:border-accent focus:outline-none"
                />
              </div>
            )}
            <ul role="listbox" className="max-h-[240px] overflow-y-auto">
              {filteredPlans.length === 0 && (
                <li className="px-2 py-2 text-xs text-muted">
                  {tx(locale, "Belum ada rencana tersimpan.", "No saved plans yet.")}
                </li>
              )}
              {filteredPlans.map((plan) => {
                const active = activePlan?.key === plan.key;
                return (
                  <li key={plan.key}>
                    <Link
                      href={planHref(plan)}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl px-2 py-2 text-xs transition-colors",
                        active
                          ? "bg-accent/20 text-strong"
                          : "text-muted hover:bg-line/5 hover:text-strong",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide",
                              plan.model === "offline"
                                ? "bg-accent/25 text-accent-soft"
                                : "bg-info/20 text-info",
                            )}
                          >
                            {modelLabel(plan.model)}
                          </span>
                          {plan.isFavorite && (
                            <Star
                              className="h-3 w-3 shrink-0 fill-warning text-warning"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate font-medium">{plan.title}</span>
                        </span>
                        <span className="mt-0.5 block line-clamp-1 text-[11px] text-muted">
                          {plan.subtitle}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-mono text-xs tabular-nums text-strong">
                          {plan.score != null ? plan.score : "—"}
                        </span>
                        <span className="block text-[10px] text-muted">
                          {formatDateId(plan.updatedAt ?? plan.createdAt, locale)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="p-2">
            <form onSubmit={handleJump} className="flex items-center gap-1.5">
              <div className="flex h-9 flex-1 items-center gap-1.5 rounded-xl border border-line/12 bg-raised px-2.5">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                <input
                  type="text"
                  value={jumpValue}
                  onChange={(e) => {
                    setJumpValue(e.target.value);
                    setJumpError(null);
                  }}
                  placeholder={tx(
                    locale,
                    "Buka via ID (offline:... / online:...)",
                    "Open by ID (offline:... / online:...)",
                  )}
                  aria-label={tx(locale, "Buka rencana via ID", "Open plan by ID")}
                  className="w-full bg-transparent text-[11px] text-strong placeholder:text-muted/70 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                aria-label={tx(locale, "Buka rencana", "Open plan")}
                className="mercury-btn-primary inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
            {jumpError && <p className="px-1 pt-1.5 text-[10px] text-danger">{jumpError}</p>}

            <Link
              href="/planning"
              onClick={() => setOpen(false)}
              className="mt-2 flex h-9 items-center justify-center gap-1.5 rounded-xl border border-dashed border-line/15 text-xs font-medium text-accent-soft transition-colors hover:border-accent-soft/50 hover:text-strong"
            >
              <span>{tx(locale, "+ Rencana Baru", "+ New Plan")}</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function PlanSwitcherSkeleton() {
  return (
    <span className="inline-flex h-9 w-[180px] animate-pulse items-center gap-2 rounded-4xl border border-line/10 bg-raised px-3.5">
      <Layers className="h-4 w-4 text-muted" aria-hidden="true" />
      <span className="h-3 w-24 rounded-full bg-line/10" />
    </span>
  );
}
