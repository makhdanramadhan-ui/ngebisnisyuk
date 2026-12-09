"use client";

import { Search, X } from "lucide-react";
import { useId, useMemo, useState } from "react";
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
  const isSearching = query.trim().length > 0;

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
        <div
          role="group"
          aria-label="Sektor usaha"
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
        >
          {[{ id: "semua" as const, label: "Semua" }, ...CATEGORY_SECTORS].map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={sector === option.id}
              onClick={() => setSector(option.id)}
              className={cn(
                "h-8 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                sector === option.id
                  ? "border-accent bg-accent/20 text-strong"
                  : "border-line/12 bg-raised text-muted hover:border-accent/50 hover:text-strong",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {visibleCategories.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line/15 px-4 py-8 text-center text-sm text-muted">
          Belum ada jenis usaha yang cocok dengan &ldquo;{query.trim()}&rdquo;. Coba kata lain,
          misalnya &ldquo;makanan&rdquo;, &ldquo;toko&rdquo;, atau &ldquo;servis&rdquo;.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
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
                  style={{ backgroundColor: meta.softBg, color: meta.color }}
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
