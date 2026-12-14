"use client";

import { CalendarDays, CheckCircle2, Lightbulb, ShieldAlert } from "lucide-react";
import type { AiAdvice } from "@/lib/ai/advisor";
import { tx, useLocale } from "@/lib/client/locale";

export function AiAdviceCards({
  advice,
  strengthTitleId = "Kelebihan Lokasi",
  strengthTitleEn = "Location Strengths",
}: {
  advice: AiAdvice;
  strengthTitleId?: string;
  strengthTitleEn?: string;
}) {
  const { locale } = useLocale();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-success/30 bg-success-strong/18 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{tx(locale, strengthTitleId, strengthTitleEn)}</span>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-body">
            {advice.kelebihan.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-warning/30 bg-warning-strong/18 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-warning">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{tx(locale, "Risiko & Tantangan", "Risks & Challenges")}</span>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-body">
            {advice.risiko.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-accent/20 bg-accent/18 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-accent-soft">
            <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{tx(locale, "Strategi Diferensiasi", "Differentiation Strategy")}</span>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-body">
            {advice.strategi.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {advice.rencana30Hari && advice.rencana30Hari.length > 0 && (
        <div className="rounded-2xl border border-line/12 bg-raised/70 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-strong">
            <CalendarDays className="h-4 w-4 text-accent-soft" aria-hidden="true" />
            <span>{tx(locale, "Rencana Aksi 30 Hari", "30-Day Action Plan")}</span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {advice.rencana30Hari.map((week, idx) => (
              <div
                key={`${week.minggu}-${idx}`}
                className="rounded-xl border border-line/10 bg-surface/75 p-3 text-xs"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-accent-soft">
                  {week.minggu}
                </p>
                <p className="mt-1 font-medium text-strong">{week.fokus}</p>
                <p className="mt-0.5 text-[11px] text-success">
                  {tx(locale, "Target:", "Target:")} {week.target}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-snug text-muted">
                  {week.langkah.map((step, sIdx) => (
                    <li key={sIdx}>{step}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
