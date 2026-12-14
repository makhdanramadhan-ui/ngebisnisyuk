"use client";

import { Check, Search } from "lucide-react";
import { useState } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { searchCategories } from "@/lib/client/categorySearch";
import { BUSINESS_CATEGORIES, CATEGORY_META, CATEGORY_SECTORS } from "@/lib/client/constants";
import { cn } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import type { BusinessCategory } from "@/lib/scoring/types";

type CategoryPickerProps = {
  selected: BusinessCategory;
  onSelect: (category: BusinessCategory) => void;
};

export function CategoryPicker({ selected, onSelect }: CategoryPickerProps) {
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("");
  const categories = query.trim() ? searchCategories(query) : BUSINESS_CATEGORIES;
  const visible = sector
    ? categories.filter((id) => CATEGORY_META[id].sector === sector)
    : categories;

  return (
    <section
      aria-label={tx(locale, "Kategori usaha offline", "Offline business categories")}
      className="mt-4 space-y-3"
    >
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,38%)]">
        <label className="flex items-center gap-2 rounded-xl border border-line/12 bg-line/[0.04] px-3 focus-within:border-accent-soft">
          <Search className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            type="search"
            aria-label={tx(locale, "Cari kategori usaha", "Search business category")}
            placeholder={tx(
              locale,
              "Cari usaha, mis. kopi atau gym",
              "Search business, e.g. coffee or gym",
            )}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                if (visible[0]) onSelect(visible[0]);
              }
            }}
            className="h-10 w-full min-w-0 bg-transparent text-sm text-strong outline-none placeholder:text-muted"
          />
        </label>
        <select
          aria-label={tx(locale, "Filter sektor usaha", "Filter business sector")}
          value={sector}
          onChange={(event) => setSector(event.target.value)}
          className="h-10 min-w-0 truncate rounded-xl border border-line/12 bg-surface px-3 text-xs text-strong focus-visible:outline-accent-soft"
        >
          <option value="">
            {tx(
              locale,
              `Semua sektor (${BUSINESS_CATEGORIES.length})`,
              `All sectors (${BUSINESS_CATEGORIES.length})`,
            )}
          </option>
          {CATEGORY_SECTORS.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span role="status" className="text-muted">
          {visible.length} {tx(locale, "kategori", "categories")}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-strong">
          <Check aria-hidden="true" className="size-4 text-accent-soft" />
          {tx(locale, "Pilihan:", "Selected:")} {CATEGORY_META[selected].label}
        </span>
      </div>
      {visible.length ? (
        <div
          key={`${sector}:${query}`}
          className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto p-1 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:max-h-none lg:grid-cols-8 xl:grid-cols-6 2xl:grid-cols-8"
        >
          {visible.map((category) => {
            const meta = CATEGORY_META[category];
            const active = selected === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelect(category)}
                aria-pressed={active}
                title={meta.label}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center text-[11px] font-medium leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-accent-soft",
                  active
                    ? "border-accent-soft bg-accent/15 text-strong"
                    : "border-line/10 bg-line/[0.025] text-muted hover:border-line/25 hover:bg-line/[0.06] hover:text-strong",
                )}
              >
                <span style={active ? { color: meta.color } : undefined}>
                  <CategoryIcon category={category} className="size-4" />
                </span>
                {meta.shortLabel}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="py-3 text-center text-sm text-muted">
          {tx(locale, "Kategori tidak ditemukan. ", "No matching categories found. ")}
          <button
            type="button"
            className="text-accent-soft underline"
            onClick={() => {
              setQuery("");
              setSector("");
            }}
          >
            {tx(locale, "Tampilkan semua", "Show all")}
          </button>
        </p>
      )}
    </section>
  );
}
