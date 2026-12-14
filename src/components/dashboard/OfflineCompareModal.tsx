"use client";

import { useQueries } from "@tanstack/react-query";
import { ArrowRight, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { fetchReport, type ReportDetailResponse } from "@/lib/client/api";
import { CATEGORY_META } from "@/lib/client/constants";
import { cn, formatNumber, formatRupiah, resolveCanonicalCategory } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import type { BreakEvenResult } from "@/lib/finance/breakEven";

type CompareEntry = {
  id: string;
  data: ReportDetailResponse;
  targetCategoryName: string;
  targetScore: number | null;
  competitorCount: number;
  demandCount: number;
  capital: number | null;
  paybackMonths: number | null;
  monthlyNetProfit: number | null;
};

function extractCompareEntry(id: string, data: ReportDetailResponse): CompareEntry {
  const { report, manualCompetitors } = data;
  const canonical = resolveCanonicalCategory(report.businessPlan?.jenis);
  const catRow =
    (canonical ? report.scores.categories.find((c) => c.category === canonical) : null) ??
    [...report.scores.categories].sort((a, b) => (b.score ?? -1) - (a.score ?? -1))[0];

  const extras = (report.extras ?? {}) as { bepResult?: BreakEvenResult; bepInput?: { modalAwal?: number } };
  const capital =
    extras.bepInput?.modalAwal ??
    (typeof report.businessPlan?.modal === "number" ? report.businessPlan.modal : null);

  return {
    id,
    data,
    targetCategoryName:
      (canonical ? CATEGORY_META[canonical].label : null) ?? catRow?.name ?? "-",
    targetScore: catRow?.score ?? null,
    competitorCount: (catRow?.competitorCount ?? 0) + manualCompetitors.length,
    demandCount: report.scores.demandPoints?.length ?? 0,
    capital,
    paybackMonths: extras.bepResult?.bepBulan ?? null,
    monthlyNetProfit: extras.bepResult?.labaBersihBulanan ?? null,
  };
}

export function OfflineCompareModal({
  reportIds,
  onClose,
}: {
  reportIds: string[];
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const queries = useQueries({
    queries: reportIds.map((id) => ({
      queryKey: ["report", id],
      queryFn: () => fetchReport(id),
      staleTime: 30_000,
    })),
  });

  useEffect(() => {
    if (reportIds.length < 2) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, reportIds.length]);

  if (reportIds.length < 2) return null;

  const isLoading = queries.some((q) => q.isLoading);
  const entries: CompareEntry[] = queries
    .map((q, idx) => (q.data ? extractCompareEntry(reportIds[idx], q.data) : null))
    .filter((item): item is CompareEntry => item !== null);

  const bestScore = Math.max(
    ...entries.map((e) => (typeof e.targetScore === "number" ? e.targetScore : -1)),
  );
  const lowestCompetitors = Math.min(...entries.map((e) => e.competitorCount));
  const fastestPayback = Math.min(
    ...entries.map((e) => (typeof e.paybackMonths === "number" ? e.paybackMonths : Infinity)),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tx(locale, "Perbandingan Lokasi Offline", "Offline Location Comparison")}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-[920px] flex-col overflow-hidden rounded-3xl border border-line/15 bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-medium text-strong">
              {tx(
                locale,
                `Perbandingan ${reportIds.length} Lokasi Offline`,
                `Compare ${reportIds.length} Offline Locations`,
              )}
            </h2>
            <p className="text-xs text-muted">
              {tx(
                locale,
                "Bandingkan skor peluang, jumlah kompetitor, titik permintaan, modal, dan perkiraan balik modal.",
                "Compare opportunity scores, competitor counts, demand drivers, capital, and estimated payback.",
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tx(locale, "Tutup perbandingan", "Close comparison")}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-line/10 hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{tx(locale, "Memuat data lokasi...", "Loading location data...")}</span>
            </div>
          ) : entries.length < 2 ? (
            <p className="py-10 text-center text-sm text-muted">
              {tx(
                locale,
                "Minimal 2 lokasi valid diperlukan untuk perbandingan.",
                "At least 2 valid locations are required for comparison.",
              )}
            </p>
          ) : (
            <div
              className={cn(
                "grid grid-cols-1 gap-4",
                entries.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3",
              )}
            >
              {entries.map((entry) => {
                const { report } = entry.data;
                const isBestScore =
                  entry.targetScore !== null && entry.targetScore === bestScore && bestScore >= 0;
                const isLowestComp = entry.competitorCount === lowestCompetitors;
                const isFastestBep =
                  entry.paybackMonths !== null && entry.paybackMonths === fastestPayback;

                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "flex flex-col justify-between rounded-2xl border p-4",
                      isBestScore ? "border-accent/45 bg-accent/8" : "border-line/12 bg-raised/70",
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-strong">
                            {report.title?.trim() || entry.targetCategoryName}
                          </h3>
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                            {report.address || `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`}
                          </p>
                        </div>
                        {isBestScore && (
                          <span className="shrink-0 rounded-full bg-success/20 px-2 py-0.5 text-[10px] font-semibold text-success">
                            {tx(locale, "Skor Tertinggi", "Top Score")}
                          </span>
                        )}
                      </div>

                      <dl className="mt-4 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between border-b border-line/10 pb-1.5">
                          <dt className="text-muted">{tx(locale, "Kategori", "Category")}</dt>
                          <dd className="font-medium text-strong">{entry.targetCategoryName}</dd>
                        </div>
                        <div className="flex items-center justify-between border-b border-line/10 pb-1.5">
                          <dt className="text-muted">{tx(locale, "Skor Peluang", "Opportunity Score")}</dt>
                          <dd className="font-mono font-semibold text-strong">
                            {entry.targetScore !== null ? `${entry.targetScore}/100` : "—"}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between border-b border-line/10 pb-1.5">
                          <dt className="text-muted">{tx(locale, "Kompetitor", "Competitors")}</dt>
                          <dd className={cn("font-mono font-medium", isLowestComp ? "text-success" : "text-strong")}>
                            {entry.competitorCount}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between border-b border-line/10 pb-1.5">
                          <dt className="text-muted">{tx(locale, "Titik Permintaan", "Demand Points")}</dt>
                          <dd className="font-mono font-medium text-strong">{entry.demandCount}</dd>
                        </div>
                        <div className="flex items-center justify-between border-b border-line/10 pb-1.5">
                          <dt className="text-muted">{tx(locale, "Radius & Keyakinan", "Radius & Confidence")}</dt>
                          <dd className="font-medium text-strong">
                            {report.radiusKm} km · {report.scores.confidence.level}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between border-b border-line/10 pb-1.5">
                          <dt className="text-muted">{tx(locale, "Modal Awal", "Initial Capital")}</dt>
                          <dd className="font-mono font-medium text-strong">
                            {entry.capital !== null ? formatRupiah(entry.capital, locale) : tx(locale, "Belum diisi", "Not set")}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between border-b border-line/10 pb-1.5">
                          <dt className="text-muted">{tx(locale, "Balik Modal (BEP)", "Payback (BEP)")}</dt>
                          <dd className={cn("font-mono font-semibold", isFastestBep ? "text-success" : "text-strong")}>
                            {entry.paybackMonths !== null
                              ? `${formatNumber(entry.paybackMonths, 1, locale)} ${tx(locale, "bln", "mo")}`
                              : tx(locale, "Belum disimulasikan", "Not simulated")}
                          </dd>
                        </div>
                        {entry.monthlyNetProfit !== null && (
                          <div className="flex items-center justify-between pb-1">
                            <dt className="text-muted">{tx(locale, "Laba Bersih / Bln", "Monthly Net Profit")}</dt>
                            <dd className="font-mono font-medium text-strong">
                              {formatRupiah(entry.monthlyNetProfit, locale)}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <Link
                      href={`/dashboard?plan=offline:${encodeURIComponent(entry.id)}`}
                      onClick={onClose}
                      className="mercury-btn-frosted mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium"
                    >
                      <span>{tx(locale, "Buka Rencana", "Open Plan")}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
