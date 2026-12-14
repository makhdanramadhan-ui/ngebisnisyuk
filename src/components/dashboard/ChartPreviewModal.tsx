"use client";

import { X } from "lucide-react";
import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";

export type ChartSectionTab = {
  id: string;
  label: string;
};

type ChartPreviewModalProps = {
  open: boolean;
  title: string;
  subtitle: string;
  tabs: readonly ChartSectionTab[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onClose: () => void;
  children: ReactNode;
};

/** Full-screen accessible modal displaying interactive controls and enlarged visuals for a clicked chart. */
export function ChartPreviewModal({
  open,
  title,
  subtitle,
  tabs,
  activeTab,
  onSelectTab,
  onClose,
  children,
}: ChartPreviewModalProps) {
  const { locale } = useLocale();
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="dashboard-blue fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6"
    >
      <button
        type="button"
        aria-label={tx(locale, "Tutup preview grafik", "Close chart preview")}
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
      />

      <div className="mercury-card relative z-10 flex max-h-[90vh] w-full max-w-[1160px] flex-col overflow-hidden rounded-3xl shadow-2xl">
        <div className="flex flex-col gap-3 border-b border-line/10 bg-surface-2/85 px-5 py-4 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={titleId} className="truncate text-lg font-semibold text-strong sm:text-xl">
                {title}
              </h2>
              <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={tx(locale, "Tutup modal preview", "Close preview modal")}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line/12 bg-raised text-body transition-colors hover:bg-raised-hover hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {tabs.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition-colors",
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-line/12 bg-raised text-muted hover:text-strong",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-7">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
