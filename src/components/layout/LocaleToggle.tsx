"use client";

import { cx } from "@/lib/client/cx";
import { useLocale, type Locale } from "@/lib/client/locale";

const OPTIONS: Array<{ value: Locale; label: string; title: string }> = [
  { value: "id", label: "ID", title: "Bahasa Indonesia" },
  { value: "en", label: "EN", title: "English" },
];

export function LocaleToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useLocale();

  return (
    <div
      role="group"
      aria-label={locale === "en" ? "Language selector" : "Pilih bahasa"}
      className={cx(
        "mercury-btn-frosted inline-flex h-9 shrink-0 items-center rounded-4xl p-0.5 text-xs font-medium",
        className,
      )}
    >
      {OPTIONS.map((opt) => {
        const active = locale === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setLocale(opt.value)}
            aria-pressed={active}
            aria-label={opt.value === "id" ? "ID — Bahasa Indonesia" : "EN — English"}
            title={opt.title}
            className={cx(
              "inline-flex h-8 min-w-[32px] items-center justify-center rounded-4xl px-2 text-[11px] font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
              active ? "bg-accent-hover text-white shadow-sm" : "text-muted hover:text-strong",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
