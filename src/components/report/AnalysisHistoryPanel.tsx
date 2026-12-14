"use client";

import { Clock, History } from "lucide-react";
import type { AnalysisHistoryEntry } from "@/lib/client/analysisHistory";
import { formatDateId, formatRupiah } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";

export function AnalysisHistoryPanel({
  entries,
  createdAt,
  initialScore,
  initialPrice,
  initialCompetitorCount,
}: {
  entries: AnalysisHistoryEntry[];
  createdAt: string;
  initialScore: number | null;
  initialPrice?: number;
  initialCompetitorCount?: number;
}) {
  const { locale } = useLocale();

  const eventLabel: Record<AnalysisHistoryEntry["event"], string> = {
    created: tx(locale, "Analisis Awal", "Initial Analysis"),
    competitor_added: tx(locale, "Kompetitor Ditambahkan", "Competitor Added"),
    competitor_removed: tx(locale, "Kompetitor Dihapus", "Competitor Removed"),
    price_updated: tx(locale, "Harga Diperbarui", "Price Updated"),
    bep_simulated: tx(locale, "Simulasi BEP", "BEP Simulated"),
    ai_generated: tx(locale, "Saran AI Dibuat", "AI Advice Generated"),
  };

  const timeline: AnalysisHistoryEntry[] =
    entries.length > 0
      ? entries
      : [
          {
            id: "initial",
            timestamp: createdAt,
            event: "created",
            score: initialScore,
            price: initialPrice,
            competitorCount: initialCompetitorCount,
            detail: tx(locale, "Snapshot analisis awal dibuat", "Initial analysis snapshot created"),
          },
        ];

  return (
    <section className="mercury-card rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-accent-soft" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-strong">
            {tx(locale, "Riwayat Perubahan Analisis", "Analysis Change History")}
          </h3>
        </div>
        <span className="text-[11px] text-muted">
          {timeline.length} {tx(locale, "catatan", "entries")}
        </span>
      </div>

      <ul className="mt-3 divide-y divide-line/10">
        {timeline.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-accent-soft">
                  {eventLabel[item.event]}
                </span>
                <span className="font-medium text-strong">{item.detail}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {formatDateId(item.timestamp, locale)}
                </span>
                {item.competitorCount !== undefined && (
                  <span>
                    {tx(locale, "Kompetitor", "Competitors")}: {item.competitorCount}
                  </span>
                )}
                {item.price !== undefined && (
                  <span>
                    {tx(locale, "Harga", "Price")}: {formatRupiah(item.price, locale)}
                  </span>
                )}
              </div>
            </div>

            {item.score !== null && (
              <span className="shrink-0 rounded-full border border-line/12 bg-raised px-2.5 py-0.5 font-mono text-[11px] font-semibold text-strong">
                {tx(locale, "Skor", "Score")} {item.score}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
