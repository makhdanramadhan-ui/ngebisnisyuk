"use client";

import { Compass, Layers, MapPin, RotateCcw, Search, Store, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { CATEGORY_META, DEMO_PRESETS } from "@/lib/client/constants";
import { cn } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { searchCategories } from "@/lib/client/categorySearch";
import type { BusinessCategory } from "@/lib/scoring/types";

export type PlannerSearchSelectEvent =
  | { type: "category"; category: BusinessCategory }
  | { type: "preset"; lat: number; lng: number; address: string }
  | { type: "niche"; nicheId: string }
  | { type: "reset-draft" };

export const PLANNER_SEARCH_EVENT = "ngebisnisyuk:planner-search-select";

export function dispatchPlannerSearchAction(detail: PlannerSearchSelectEvent) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<PlannerSearchSelectEvent>(PLANNER_SEARCH_EVENT, { detail }));
}

type SearchItem = {
  id: string;
  group: string;
  label: string;
  sublabel?: string;
  icon: "category" | "location" | "niche" | "action";
  run: () => void;
};

type OnlineNicheSummary = {
  id: string;
  label: string;
  contohProduk: string;
};

export function PlannerSearchDialog({
  mode,
  open,
  onClose,
}: {
  mode: "offline" | "online";
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [onlineNiches, setOnlineNiches] = useState<OnlineNicheSummary[]>([]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open || mode !== "online" || onlineNiches.length > 0) return;
    let active = true;
    fetch("/api/online/benchmarks")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { niches?: OnlineNicheSummary[] } | null) => {
        if (active && data?.niches) setOnlineNiches(data.niches);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, mode, onlineNiches.length]);

  const items = useMemo<SearchItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchItem[] = [];

    if (mode === "offline") {
      const matchedCats = q
        ? searchCategories(q).slice(0, 8)
        : (Object.keys(CATEGORY_META) as BusinessCategory[]).slice(0, 6);
      for (const cat of matchedCats) {
        const meta = CATEGORY_META[cat];
        list.push({
          id: `cat:${cat}`,
          group: tx(locale, "Kategori Usaha", "Business Categories"),
          label: meta.label,
          sublabel: meta.shortLabel,
          icon: "category",
          run: () => {
            dispatchPlannerSearchAction({ type: "category", category: cat });
            onClose();
          },
        });
      }

      for (const preset of DEMO_PRESETS) {
        if (
          !q ||
          preset.label.toLowerCase().includes(q) ||
          preset.address.toLowerCase().includes(q)
        ) {
          list.push({
            id: `preset:${preset.label}`,
            group: tx(locale, "Lokasi Contoh", "Sample Locations"),
            label: preset.label,
            sublabel: preset.address,
            icon: "location",
            run: () => {
              dispatchPlannerSearchAction({
                type: "preset",
                lat: preset.lat,
                lng: preset.lng,
                address: preset.address,
              });
              onClose();
            },
          });
        }
      }
    } else {
      const matchedNiches = onlineNiches.filter(
        (n) =>
          !q ||
          n.label.toLowerCase().includes(q) ||
          n.contohProduk.toLowerCase().includes(q) ||
          n.id.toLowerCase().includes(q),
      );
      for (const niche of matchedNiches.slice(0, 10)) {
        list.push({
          id: `niche:${niche.id}`,
          group: tx(locale, "Niche Online", "Online Niches"),
          label: niche.label,
          sublabel: niche.contohProduk,
          icon: "niche",
          run: () => {
            dispatchPlannerSearchAction({ type: "niche", nicheId: niche.id });
            onClose();
          },
        });
      }
    }

    const actions: SearchItem[] = [
      {
        id: "action:dashboard",
        group: tx(locale, "Navigasi", "Navigation"),
        label: tx(locale, "Buka Dashboard & Riwayat Rencana", "Open Dashboard & Plan History"),
        icon: "action",
        run: () => {
          onClose();
          router.push("/dashboard");
        },
      },
      {
        id: "action:switch-mode",
        group: tx(locale, "Navigasi", "Navigation"),
        label:
          mode === "offline"
            ? tx(locale, "Pindah ke Perencanaan Online", "Switch to Online Planning")
            : tx(locale, "Pindah ke Perencanaan Offline", "Switch to Offline Planning"),
        icon: "action",
        run: () => {
          onClose();
          router.push(mode === "offline" ? "/planning/online" : "/planning/offline");
        },
      },
      {
        id: "action:reset-draft",
        group: tx(locale, "Draft", "Draft"),
        label: tx(locale, "Reset Draft Saat Ini", "Reset Current Draft"),
        icon: "action",
        run: () => {
          dispatchPlannerSearchAction({ type: "reset-draft" });
          onClose();
        },
      },
    ];

    for (const action of actions) {
      if (!q || action.label.toLowerCase().includes(q)) {
        list.push(action);
      }
    }

    return list;
  }, [locale, mode, onClose, onlineNiches, query, router]);

  if (!open || typeof document === "undefined") return null;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        items.length === 0 ? 0 : (prev - 1 + items.length) % items.length,
      );
    } else if (event.key === "Enter" && items[activeIndex]) {
      event.preventDefault();
      items[activeIndex].run();
    }
  }

  function closeDialog() {
    setQuery("");
    setActiveIndex(0);
    onClose();
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={closeDialog}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tx(locale, "Pencarian cepat perencana", "Planner quick search")}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-[560px] overflow-hidden rounded-3xl border border-line/15 bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-center gap-3 border-b border-line/10 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={
              mode === "offline"
                ? tx(
                    locale,
                    "Cari kategori usaha, lokasi contoh, atau aksi...",
                    "Search business category, sample location, or action...",
                  )
                : tx(
                    locale,
                    "Cari niche marketplace, produk, atau aksi...",
                    "Search marketplace niche, product, or action...",
                  )
            }
            className="h-8 flex-1 bg-transparent text-sm text-strong placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={tx(locale, "Tutup pencarian", "Close search")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-line/10 hover:text-strong"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul
          role="listbox"
          aria-label={tx(locale, "Hasil pencarian", "Search results")}
          className="max-h-[340px] overflow-y-auto p-2"
        >
          {items.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-muted">
              {tx(locale, "Tidak ada hasil yang cocok.", "No matching results.")}
            </li>
          ) : (
            items.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <li key={item.id} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.run}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors",
                      selected ? "bg-accent/20 text-strong" : "text-body hover:bg-line/8",
                    )}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-raised text-accent-soft">
                      {item.icon === "category" && <Store className="h-4 w-4" aria-hidden="true" />}
                      {item.icon === "location" && <MapPin className="h-4 w-4" aria-hidden="true" />}
                      {item.icon === "niche" && <Layers className="h-4 w-4" aria-hidden="true" />}
                      {item.icon === "action" &&
                        (item.id.includes("reset") ? (
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Compass className="h-4 w-4" aria-hidden="true" />
                        ))}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-strong">{item.label}</p>
                      {item.sublabel && (
                        <p className="truncate text-xs text-muted">{item.sublabel}</p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full border border-line/10 px-2 py-0.5 text-[10px] text-muted">
                      {item.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-line/10 px-4 py-2 text-[11px] text-muted">
          <span>
            {tx(
              locale,
              "↑↓ navigasi · Enter pilih · Esc tutup",
              "↑↓ navigate · Enter select · Esc close",
            )}
          </span>
          <span className="font-mono">Ctrl/⌘ + K</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
