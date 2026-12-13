"use client";

import { Check, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { searchCategories } from "@/lib/client/categorySearch";
import { CATEGORY_META } from "@/lib/client/constants";
import { cn } from "@/lib/client/format";
import type { BusinessCategory } from "@/lib/scoring/types";

type CategoryPickerProps = {
  selected: BusinessCategory;
  onSelect: (category: BusinessCategory) => void;
  compact?: boolean;
};

export function CategoryPicker({ selected, onSelect, compact = false }: CategoryPickerProps) {
  const searchId = useId();
  const listboxId = useId();
  const comboboxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedMeta = CATEGORY_META[selected];
  const [query, setQuery] = useState(selectedMeta.label);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  // If the user hasn't typed something different from the selected label, show all top suggestions on focus
  const effectiveQuery =
    query.trim().toLowerCase() === selectedMeta.label.toLowerCase() ? "" : query;

  const suggestions = useMemo(() => searchCategories(effectiveQuery).slice(0, 8), [effectiveQuery]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (comboboxRef.current && !comboboxRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function selectSuggestion(category: BusinessCategory) {
    onSelect(category);
    setQuery(CATEGORY_META[category].label);
    setIsDropdownOpen(false);
    setHighlightedIndex(0);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setHighlightedIndex(0);
      } else if (suggestions.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setHighlightedIndex(Math.max(0, suggestions.length - 1));
      } else if (suggestions.length > 0) {
        setHighlightedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      }
    } else if (e.key === "Enter" && isDropdownOpen) {
      e.preventDefault();
      const chosen = suggestions[highlightedIndex];
      if (chosen) selectSuggestion(chosen);
    } else if (e.key === "Escape") {
      setIsDropdownOpen(false);
    }
  }

  return (
    <div className={compact ? "mt-4 space-y-1.5" : "mt-5 space-y-2"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={searchId}
          className={
            compact
              ? "block text-[11px] font-medium text-muted"
              : "block text-xs font-medium text-body"
          }
        >
          {compact
            ? "Cari kategori lainnya"
            : "Cari Jenis Usaha Offline (pilih saran untuk autofill kategori)"}
        </label>
        {!compact && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-accent/35 bg-accent/15 px-3 py-1 text-xs font-medium text-strong">
            <span
              className="flex h-4 w-4 items-center justify-center rounded"
              style={{ color: selectedMeta.color }}
            >
              <CategoryIcon category={selected} className="h-3.5 w-3.5" />
            </span>
            <span>{selectedMeta.label}</span>
            <Check className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
          </span>
        )}
      </div>

      <div ref={comboboxRef} className="relative">
        <div
          className={cn(
            "relative flex items-center rounded-xl border border-line/10 bg-line/[0.04] transition-colors focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/20",
            compact && "rounded-2xl",
          )}
        >
          <Search
            className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-muted"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id={searchId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isDropdownOpen}
            aria-controls={listboxId}
            aria-activedescendant={
              isDropdownOpen && suggestions.length > 0
                ? `${listboxId}-option-${highlightedIndex}`
                : undefined
            }
            value={query}
            onFocus={() => {
              setIsDropdownOpen(true);
              setHighlightedIndex(0);
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              setIsDropdownOpen(true);
              setHighlightedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ketik jenis usaha (mis. kopi, laundry, apotek, bengkel, barbershop)..."
            autoComplete="off"
            className={cn(
              "w-full bg-transparent px-3 text-sm text-strong placeholder:text-muted/60 focus:outline-none",
              compact ? "h-10" : "h-11",
            )}
          />
          {query && (
            <button
              type="button"
              aria-label="Hapus kata kunci pencarian"
              onClick={() => {
                setQuery("");
                setIsDropdownOpen(true);
                setHighlightedIndex(0);
                inputRef.current?.focus();
              }}
              className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised-hover hover:text-strong"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {isDropdownOpen && (
          <div
            id={listboxId}
            role="listbox"
            aria-label="Saran kategori usaha offline"
            className="absolute left-0 right-0 z-[600] mt-1.5 overflow-hidden rounded-2xl border border-line/15 bg-surface shadow-[0_14px_34px_rgba(0,0,0,0.28)]"
          >
            {suggestions.length === 0 ? (
              <div className="px-4 py-3.5 text-xs text-muted">
                Belum ada jenis usaha yang cocok dengan &ldquo;{query.trim()}&rdquo;. Coba kata
                lain, misalnya &ldquo;makanan&rdquo;, &ldquo;toko&rdquo;, atau &ldquo;servis&rdquo;.
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto py-1">
                {suggestions.map((category, idx) => {
                  const meta = CATEGORY_META[category];
                  const isActive = selected === category;
                  const isHighlighted = highlightedIndex === idx;
                  return (
                    <button
                      key={category}
                      id={`${listboxId}-option-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectSuggestion(category);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors",
                        isHighlighted ? "bg-raised-hover" : "bg-transparent hover:bg-raised",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                          style={{ backgroundColor: `${meta.color}22`, color: meta.color }}
                        >
                          <CategoryIcon category={category} className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <span className="block truncate text-xs font-medium text-strong">
                            {meta.label}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-muted">
                            {meta.hint}
                          </span>
                        </div>
                      </div>
                      {isActive && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-accent-soft"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
