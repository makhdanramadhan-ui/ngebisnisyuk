"use client";

import { Sparkles, X } from "lucide-react";
import { useState } from "react";
import { dismissOnboarding, isOnboardingDismissed } from "@/lib/client/drafts";
import { tx, useLocale } from "@/lib/client/locale";

export function OnboardingBanner({
  surface,
  titleId,
  titleEn,
  stepsId,
  stepsEn,
}: {
  surface: "gateway" | "offline" | "online";
  titleId: string;
  titleEn: string;
  stepsId: string[];
  stepsEn: string[];
}) {
  const { locale } = useLocale();
  const [dismissed, setDismissed] = useState(() => isOnboardingDismissed(surface));

  if (dismissed) return null;

  const steps = locale === "en" ? stepsEn : stepsId;

  return (
    <div className="mb-5 rounded-2xl border border-accent/25 bg-accent/10 px-4 py-3.5 text-xs text-body">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-strong">
          <Sparkles className="h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
          <span className="font-medium">{tx(locale, titleId, titleEn)}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            dismissOnboarding(surface);
            setDismissed(true);
          }}
          aria-label={tx(locale, "Tutup panduan", "Dismiss guide")}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted hover:bg-line/10 hover:text-strong"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <ol className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {steps.map((step, i) => (
          <li key={step} className="flex items-start gap-2 rounded-xl bg-surface/60 px-2.5 py-1.5">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent/25 text-[10px] font-semibold text-accent-soft">
              {i + 1}
            </span>
            <span className="leading-snug text-body">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
