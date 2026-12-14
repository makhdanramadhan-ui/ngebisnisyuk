"use client";

import type { LucideIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/client/format";

export type PillTab<K extends string> = {
  key: K;
  label: string;
  icon: LucideIcon;
};

type PillTabsProps<K extends string> = {
  tabs: ReadonlyArray<PillTab<K>>;
  active: K;
  onChange: (key: K) => void;
  label: string;
  className?: string;
};

type IndicatorRect = { x: number; width: number };

export function PillTabs<K extends string>({
  tabs,
  active,
  onChange,
  label,
  className,
}: PillTabsProps<K>) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<IndicatorRect | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => {
      const tab = list.querySelector<HTMLElement>(`[data-tab-key="${active}"]`);
      if (tab) setIndicator({ x: tab.offsetLeft, width: tab.offsetWidth });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [active]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.key === active);
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(index + step + tabs.length) % tabs.length];
    onChange(next.key);
    listRef.current?.querySelector<HTMLElement>(`[data-tab-key="${next.key}"]`)?.focus();
  }

  return (
    <div className={cn("no-print overflow-x-auto pb-1", className)}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        onKeyDown={handleKeyDown}
        className="relative inline-flex items-center gap-1 rounded-4xl border border-line/10 bg-raised p-1"
      >
        {indicator && (
          <span
            aria-hidden="true"
            className="tab-indicator pointer-events-none absolute left-0 top-1 bottom-1 rounded-4xl bg-accent shadow-[0_6px_16px_color-mix(in_oklab,var(--accent)_35%,transparent)]"
            style={{ width: indicator.width, translate: `${indicator.x}px 0` }}
          />
        )}
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.key === active;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              data-tab-key={tab.key}
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onChange(tab.key)}
              className={cn(
                "relative inline-flex h-9 shrink-0 items-center gap-2 rounded-4xl px-4 text-xs font-medium transition-[color,background-color,transform] duration-200 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft sm:text-sm",
                isActive
                  ? cn("text-white", !indicator && "bg-accent")
                  : "text-muted hover:bg-line/6 hover:text-strong",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 transition-transform duration-300 ease-out",
                  isActive && "motion-safe:scale-110",
                )}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
