"use client";

import { Search, X } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { searchCategories } from "@/lib/client/categorySearch";
import { BUSINESS_CATEGORIES, CATEGORY_META, CATEGORY_SECTORS } from "@/lib/client/constants";
import { cn } from "@/lib/client/format";
import type { CategorySector } from "@/lib/scoring/constants";
import type { BusinessCategory } from "@/lib/scoring/types";

type SectorFilter = CategorySector | "semua";

type CategoryPickerProps = {
  selected: BusinessCategory;
  onSelect: (category: BusinessCategory) => void;
};

export function CategoryPicker({ selected, onSelect }: CategoryPickerProps) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState<SectorFilter>(CATEGORY_META[selected].sector);
  const [sectorDir, setSectorDir] = useState<"next" | "prev">("next");
  const sectorBarRef = useRef<HTMLDivElement>(null);
  const [sectorIndicator, setSectorIndicator] = useState<{ x: number; width: number } | null>(null);
  const isSearching = query.trim().length > 0;

  const sectorOptions = useMemo(
    () => [{ id: "semua" as const, label: "Semua" }, ...CATEGORY_SECTORS],
    [],
  );

  useLayoutEffect(() => {
    if (isSearching) return;
    const bar = sectorBarRef.current;
    if (!bar) return;
    const measure = () => {
      const btn = bar.querySelector<HTMLElement>(`[data-sector-id="${sector}"]`);
      if (btn) setSectorIndicator({ x: btn.offsetLeft, width: btn.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [sector, isSearching]);

  function handleSelectSector(next: SectorFilter) {
    if (next === sector) return;
    const prevIdx = sectorOptions.findIndex((o) => o.id === sector);
    const nextIdx = sectorOptions.findIndex((o) => o.id === next);
    setSectorDir(nextIdx >= prevIdx ? "next" : "prev");
    setSector(next);
  }

  const visibleCategories = useMemo(() => {
    if (isSearching) return searchCategories(query);
    if (sector === "semua") return BUSINESS_CATEGORIES;
    return BUSINESS_CATEGORIES.filter((category) => CATEGORY_META[category].sector === sector);
  }, [isSearching, query, sector]);

  const selectedMeta = CATEGORY_META[selected];

  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <label htmlFor={searchId} className="sr-only">
            Cari jenis usaha
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Cari dari ${BUSINESS_CATEGORIES.length} jenis usaha (mis. kopi, laundry, kos)`}
            autoComplete="off"
            className="h-11 w-full rounded-2xl border border-line/12 bg-raised pl-10 pr-10 text-sm text-strong placeholder:text-faint focus-visible:border-accent focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-line/10 hover:text-strong"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="text-xs text-muted">
          Dipilih:{" "}
          <span className="font-medium" style={{ color: selectedMeta.color }}>
            {selectedMeta.label}
          </span>
        </p>
      </div>

      {!isSearching && (
        <div className="-mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          <div
            ref={sectorBarRef}
            role="group"
            aria-label="Sektor usaha"
            className="relative inline-flex items-center gap-1 rounded-full border border-line/10 bg-raised/70 p-1"
          >
            {sectorIndicator && (
              <span
                aria-hidden="true"
                className="tab-indicator pointer-events-none absolute left-0 top-1 bottom-1 rounded-full bg-accent shadow-[0_4px_14px_color-mix(in_oklab,var(--accent)_35%,transparent)]"
                style={{ width: sectorIndicator.width, translate: `${sectorIndicator.x}px 0` }}
              />
            )}
            {sectorOptions.map((option) => {
              const active = sector === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  data-sector-id={option.id}
                  aria-pressed={active}
                  onClick={() => handleSelectSector(option.id)}
                  className={cn(
                    "relative h-8 shrink-0 rounded-full px-3.5 text-xs font-medium transition-[color,transform] duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    active ? "text-white" : "text-muted hover:text-strong",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {visibleCategories.length === 0 ? (
        <p className="animate-panel rounded-2xl border border-dashed border-line/15 px-4 py-8 text-center text-sm text-muted">
          Belum ada jenis usaha yang cocok dengan &ldquo;{query.trim()}&rdquo;. Coba kata lain,
          misalnya &ldquo;makanan&rdquo;, &ldquo;toko&rdquo;, atau &ldquo;servis&rdquo;.
        </p>
      ) : (
        <div
          key={isSearching ? `search:${query.trim()}` : `sector:${sector}`}
          className={cn(
            "animate-stagger grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
            !isSearching && (sectorDir === "next" ? "animate-tab-next" : "animate-tab-prev"),
          )}
        >
          {visibleCategories.map((category) => {
            const meta = CATEGORY_META[category];
            const isSelected = selected === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelect(category)}
                aria-pressed={isSelected}
                className={cn(
                  "group mercury-card-hover flex items-center gap-3 rounded-2xl border p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isSelected
                    ? "border-accent bg-accent/20"
                    : "border-line/12 bg-raised hover:border-accent/50",
                )}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ease-out motion-safe:group-hover:scale-110"
                  style={{ backgroundColor: `${meta.color}26`, color: meta.color }}
                >
                  <CategoryIcon category={category} className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-strong">
                    {meta.label}
                  </span>
                  <span className="block truncate text-xs text-muted">{meta.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
