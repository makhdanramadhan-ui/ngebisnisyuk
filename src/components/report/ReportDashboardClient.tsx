"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  Check,
  Copy,
  Database,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  Sparkles,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { AiAdvice } from "@/lib/ai/advisor";
import { ApiClientError, fetchReport, type ManualCompetitorItem } from "@/lib/client/api";
import { BUSINESS_CATEGORIES, CATEGORY_META } from "@/lib/client/constants";
import { CategoryOptions } from "@/components/ui/CategoryOptions";
import { PillTabs } from "@/components/ui/PillTabs";
import {
  buildPresentationSlides,
  PresentModeButton,
} from "@/components/report/PresentModeButton";
import { tx, useLocale } from "@/lib/client/locale";
import {
  cn,
  formatDateId,
  formatNumber,
  formatRupiah,
  getScoreTone,
  resolveCanonicalCategory,
} from "@/lib/client/format";
import {
  getReportExtras,
  getServerReportExtras,
  saveReportHistoryItem,
  subscribeStorage,
  updateReportExtras,
} from "@/lib/client/storage";
import type { BreakEvenInput, BreakEvenResult } from "@/lib/finance/breakEven";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";
import { AiAdvisorPanel } from "./AiAdvisorPanel";
import { BreakEvenSimulator } from "./BreakEvenSimulator";
import type { SelectedCompetitor } from "./CompetitorMap";
import { ManualCompetitorPanel } from "./ManualCompetitorPanel";
import { PermitChecklist } from "./PermitChecklist";
import { ScoreChartsAndRanking } from "./ScoreChartsAndRanking";

const CompetitorMap = dynamic(
  () => import("@/components/report/CompetitorMap").then((mod) => mod.CompetitorMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] w-full items-center justify-center rounded-2xl border border-line/12 bg-raised text-sm text-muted sm:h-[460px]">
        Memuat peta persaingan...
      </div>
    ),
  },
);

const CompetitorSpotlight3D = dynamic(
  () => import("@/components/three/CompetitorSpotlight3D").then((mod) => mod.CompetitorSpotlight3D),
  { ssr: false },
);

const ReportPdfDownloadButton = dynamic(
  () =>
    import("@/components/report/ReportPdfDownloadButton").then(
      (mod) => mod.ReportPdfDownloadButton,
    ),
  { ssr: false },
);

type TabKey = "peta" | "skor" | "simulasi" | "advisor";
const TAB_ORDER: readonly TabKey[] = ["peta", "skor", "simulasi", "advisor"];

export function ReportDashboardClient({ reportId }: { reportId: string }) {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["report", reportId],
    queryFn: () => fetchReport(reportId),
  });

  const [scoresOverride, setScoresOverride] = useState<ScoringResult | null>(null);
  const [manualOverride, setManualOverride] = useState<ManualCompetitorItem[] | null>(null);
  const [categoryOverride, setCategoryOverride] = useState<BusinessCategory | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>("peta");
  const [tabDir, setTabDir] = useState<"next" | "prev">("next");
  const [copiedLink, setCopiedLink] = useState(false);

  function handleTabChange(nextTab: TabKey) {
    if (nextTab === activeTab) return;
    setTabDir(TAB_ORDER.indexOf(nextTab) >= TAB_ORDER.indexOf(activeTab) ? "next" : "prev");
    setActiveTab(nextTab);
  }

  // Map filter & interaction states
  const [activeCategories, setActiveCategories] = useState<Set<BusinessCategory>>(
    () => new Set(BUSINESS_CATEGORIES),
  );
  const [showDemandPoints, setShowDemandPoints] = useState(true);
  const [pickMode, setPickMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedCompetitor, setSelectedCompetitor] = useState<SelectedCompetitor | null>(null);

  // Local persisted extras (dataSource, BEP simulation, simulation-backed AI advice, permit checks)
  const getExtrasSnapshot = useCallback(() => getReportExtras(reportId), [reportId]);
  const extras = useSyncExternalStore(subscribeStorage, getExtrasSnapshot, getServerReportExtras);

  const [adviceOverride, setAdviceOverride] = useState<{
    advice: AiAdvice;
    provider: "groq" | "gemini" | null;
    cached: boolean;
  } | null>(null);

  const targetCategory =
    categoryOverride ?? resolveCanonicalCategory(data?.report.businessPlan?.jenis) ?? "kafe";

  const activeAdvice =
    adviceOverride?.advice ?? extras.simulationAdvice?.advice ?? data?.report.aiAdvice ?? null;
  const adviceProvider = adviceOverride?.provider ?? extras.simulationAdvice?.provider ?? null;
  const adviceCached =
    adviceOverride?.cached ?? (!extras.simulationAdvice && Boolean(data?.report.aiAdvice));

  useEffect(() => {
    if (!data) return;
    const resolvedCat = resolveCanonicalCategory(data.report.businessPlan?.jenis);
    const catScore = resolvedCat
      ? (data.report.scores.categories.find((c) => c.category === resolvedCat)?.score ?? null)
      : null;

    saveReportHistoryItem({
      reportId: data.report.id,
      address:
        data.report.address || `${data.report.lat.toFixed(4)}, ${data.report.lng.toFixed(4)}`,
      lat: data.report.lat,
      lng: data.report.lng,
      radiusKm: data.report.radiusKm,
      category: resolvedCat,
      topScore: catScore,
      confidenceLevel: data.report.scores.confidence.level,
      createdAt: data.report.createdAt,
    });
  }, [data]);

  const scores = scoresOverride ?? data?.report.scores ?? null;
  const manualCompetitors = manualOverride ?? data?.manualCompetitors ?? [];

  const targetCategoryData = useMemo(
    () => scores?.categories.find((c) => c.category === targetCategory) ?? null,
    [scores, targetCategory],
  );

  function toggleCategoryFilter(cat: BusinessCategory) {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  function handleManualCompetitorsUpdated(
    nextScores: ScoringResult,
    nextManualList: ManualCompetitorItem[],
  ) {
    setScoresOverride(nextScores);
    setManualOverride(nextManualList);
    setSelectedCompetitor(null);
    setAdviceOverride(null);
    updateReportExtras(reportId, { simulationAdvice: undefined });
    void queryClient.invalidateQueries({ queryKey: ["report", reportId] });
  }

  function handleSimulated(input: BreakEvenInput, result: BreakEvenResult) {
    updateReportExtras(reportId, {
      simulationInput: input,
      simulationResult: result,
    });
  }

  function handleAdviceReceived(payload: {
    advice: AiAdvice;
    provider: "groq" | "gemini" | null;
    cached: boolean;
    withSimulation: boolean;
  }) {
    setAdviceOverride({
      advice: payload.advice,
      provider: payload.provider,
      cached: payload.cached,
    });

    if (payload.withSimulation) {
      updateReportExtras(reportId, {
        simulationAdvice: {
          advice: payload.advice,
          provider: payload.provider,
          updatedAt: new Date().toISOString(),
        },
      });
    }
  }

  function handleTogglePermit(key: string, checked: boolean) {
    const nextMap = {
      ...(extras.checkedPermits ?? {}),
      [key]: checked,
    };
    updateReportExtras(reportId, { checkedPermits: nextMap });
  }

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-[1360px] flex-col items-center justify-center gap-3 px-4 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>{tx(locale, "Memuat laporan analisis lokasi...", "Loading location analysis report...")}</span>
      </main>
    );
  }

  if (error || !data || !scores) {
    const is404 = error instanceof ApiClientError && error.status === 404;
    return (
      <main className="mx-auto max-w-[680px] px-4 py-16 text-center">
        <div className="mercury-card rounded-3xl p-8">
          <h1 className="text-xl font-medium text-strong">
            {is404
              ? tx(locale, "Laporan tidak ditemukan", "Report not found")
              : tx(locale, "Gagal memuat laporan", "Failed to load report")}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {is404
              ? tx(
                  locale,
                  `Laporan dengan ID "${reportId}" tidak tersedia di database.`,
                  `Report with ID "${reportId}" is not available in the database.`,
                )
              : error instanceof Error
                ? error.message
                : tx(locale, "Terjadi kesalahan saat mengambil data laporan.", "An error occurred while fetching the report.")}
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard"
              className="mercury-btn-primary inline-flex h-10 items-center rounded-4xl px-5 text-sm font-medium"
            >
              {tx(locale, "Kembali ke Dashboard", "Back to Dashboard")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const report = data.report;
  const displayAddress = report.address || `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`;
  const targetTone = getScoreTone(targetCategoryData?.score ?? null, targetCategoryData?.label, locale);
  const confidenceTone =
    scores.confidence.level === "Tinggi"
      ? "bg-success-strong/20 text-success border-success-strong/25"
      : scores.confidence.level === "Sedang"
        ? "bg-warning-strong/20 text-warning border-warning-strong/25"
        : "bg-danger-strong/20 text-danger border-danger-strong/25";
  const confidenceLabel =
    locale === "en"
      ? scores.confidence.level === "Tinggi"
        ? "High"
        : scores.confidence.level === "Sedang"
          ? "Medium"
          : "Low"
      : scores.confidence.level;

  const tabs: Array<{ key: TabKey; label: string; icon: typeof MapIcon }> = [
    { key: "peta", label: tx(locale, "Peta & Kompetitor", "Map & Competitors"), icon: MapIcon },
    { key: "skor", label: tx(locale, "Skor & Grafik", "Scores & Charts"), icon: BarChart3 },
    { key: "simulasi", label: tx(locale, "Simulasi BEP", "BEP Simulation"), icon: Calculator },
    { key: "advisor", label: tx(locale, "AI Advisor & Izin", "AI Advisor & Permits"), icon: Sparkles },
  ];

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-mono">ID: {report.id}</span>
            <span>·</span>
            <span className="tabular-nums">Radius {report.radiusKm} km</span>
            <span>·</span>
            <span>{formatDateId(report.createdAt)}</span>
            {extras.dataSource && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-info/8 px-2 py-0.5 font-medium text-info">
                  <Database className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {extras.dataSource === "snapshot" && extras.snapshotName
                      ? `Snapshot (${extras.snapshotName})`
                      : `Sumber: ${extras.dataSource}`}
                  </span>
                </span>
              </>
            )}
          </div>

          <h1 className="mt-1.5 flex items-start gap-2 text-2xl font-[480] leading-snug text-strong sm:text-[30px]">
            <MapPin className="mt-1.5 h-5 w-5 shrink-0 text-accent-soft" aria-hidden="true" />
            <span className="break-words">{displayAddress}</span>
          </h1>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <select
            aria-label={tx(locale, "Ganti kategori usaha fokus", "Switch focus business category")}
            value={targetCategory}
            onChange={(e) => setCategoryOverride(e.target.value as BusinessCategory)}
            className="h-9 rounded-full border border-line/12 bg-raised px-3.5 text-xs font-medium text-body focus-visible:outline-2 focus-visible:outline-accent"
          >
            <CategoryOptions labelPrefix={tx(locale, "Fokus: ", "Focus: ")} />
          </select>

          <button
            type="button"
            onClick={handleCopyLink}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-xs font-medium text-body"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                <span>{tx(locale, "Tersalin", "Copied")}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                <span>{tx(locale, "Salin Link", "Copy Link")}</span>
              </>
            )}
          </button>

          <PresentModeButton
            slides={buildPresentationSlides({
              locale,
              mode: "offline",
              title: report.title?.trim() || CATEGORY_META[targetCategory].label,
              subtitle: displayAddress,
              score: targetCategoryData?.score ?? null,
              scoreLabel: targetCategoryData?.label ?? null,
              provenance: `Radius ${report.radiusKm} km · ${scores.totalBusinesses} POI · ${scores.confidence.level}`,
              keyMetrics: [
                {
                  label: tx(locale, "Kompetitor Kategori", "Category Competitors"),
                  value: String(targetCategoryData?.competitorCount ?? 0),
                },
                {
                  label: tx(locale, "Titik Permintaan", "Demand Points"),
                  value: String(scores.demandPoints.length),
                },
                {
                  label: tx(locale, "Laba Bersih / Bln", "Monthly Net Profit"),
                  value: extras.simulationResult
                    ? formatRupiah(extras.simulationResult.labaBersihBulanan, locale)
                    : "—",
                },
                {
                  label: tx(locale, "Balik Modal", "Payback"),
                  value:
                    extras.simulationResult?.bepBulan != null
                      ? `${formatNumber(extras.simulationResult.bepBulan, 1, locale)} ${tx(locale, "bln", "mo")}`
                      : "—",
                },
              ],
              advice: activeAdvice,
            })}
          />

          <ReportPdfDownloadButton
            data={{
              reportId: report.id,
              address: displayAddress,
              lat: report.lat,
              lng: report.lng,
              radiusKm: report.radiusKm,
              createdAt: report.createdAt,
              targetCategory,
              scores,
              osmMeta: report.osmMeta ?? null,
              simulationResult: extras.simulationResult ?? null,
              aiAdvice: activeAdvice,
            }}
          />
        </div>
      </div>

      {/* Low Data Confidence Warning Banner */}
      {scores.confidence.level === "Rendah" && (
        <div
          role="status"
          className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-warning/30 bg-warning-strong/20 p-4 text-xs text-warning sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-medium">
                {tx(
                  locale,
                  `Kelengkapan data OpenStreetMap di titik ini masih rendah (${scores.totalBusinesses} bisnis tercatat).`,
                  `OpenStreetMap data coverage at this point is still low (${scores.totalBusinesses} businesses recorded).`,
                )}
              </p>
              <p className="mt-0.5 text-body/80">
                {tx(
                  locale,
                  "Tambahkan warung/kios lokal di sekitar lokasi lewat fitur Tambah Kompetitor Manual agar skor lebih akurat.",
                  "Add nearby local shops using Add Manual Competitor for a more accurate score.",
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleTabChange("peta")}
            className="shrink-0 rounded-full bg-warning-strong px-3.5 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
          >
            {tx(locale, "Tambah Manual", "Add Manually")}
          </button>
        </div>
      )}

      {/* Top Summary Strip */}
      <section className="animate-stagger mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Target Category Score */}
        <div className="mercury-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">
              {tx(locale, "Skor", "Score")} {CATEGORY_META[targetCategory].shortLabel}
            </span>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                targetTone.bg,
                targetTone.text,
                targetTone.border,
              )}
            >
              {targetTone.badgeText}
            </span>
          </div>
          <p className="mt-2 text-3xl font-[480] tabular-nums text-strong">
            {targetCategoryData?.score !== null && targetCategoryData?.score !== undefined
              ? `${targetCategoryData.score}/100`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {targetCategoryData?.competitorCount ?? 0} {tx(locale, "kompetitor", "competitors")} ·{" "}
            {formatNumber(targetCategoryData?.densityPerKm2 ?? 0, 2, locale)}/km²
          </p>
        </div>

        {/* Card 2: Data Confidence */}
        <div className="mercury-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">
              {tx(locale, "Kelengkapan Data", "Data Confidence")}
            </span>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                confidenceTone,
              )}
            >
              {confidenceLabel}
            </span>
          </div>
          <p className="mt-2 text-3xl font-[480] tabular-nums text-strong">
            {scores.totalBusinesses}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {tx(locale, "Bisnis terdeteksi", "Businesses detected")} ({manualCompetitors.length}{" "}
            manual · {formatNumber(scores.confidence.scaledCount, 1, locale)}/km²)
          </p>
        </div>

        {/* Card 3: BEP Summary */}
        <div className="mercury-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">
              {tx(locale, "Simulasi Balik Modal", "Break-Even Simulation")}
            </span>
            <button
              type="button"
              onClick={() => handleTabChange("simulasi")}
              className="text-[11px] font-medium text-accent-soft hover:text-strong"
            >
              {extras.simulationResult
                ? tx(locale, "Ubah →", "Edit →")
                : tx(locale, "Hitung →", "Calculate →")}
            </button>
          </div>
          <p className="mt-2 text-3xl font-[480] tabular-nums text-strong">
            {extras.simulationResult
              ? extras.simulationResult.bepBulan !== null
                ? `${formatNumber(extras.simulationResult.bepBulan, 1, locale)} ${tx(locale, "bln", "mo")}`
                : tx(locale, "Belum BEP", "Not yet BEP")
              : tx(locale, "Belum dihitung", "Not calculated")}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {extras.simulationResult
              ? `${tx(locale, "Laba/bln:", "Profit/mo:")} ${formatRupiah(extras.simulationResult.labaBersihBulanan, locale)}`
              : tx(locale, "Isi modal & target jual harian", "Enter capital & daily sales target")}
          </p>
        </div>

        {/* Card 4: AI Advisor Quick CTA */}
        <div className="mercury-inverted-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">AI Business Advisor</span>
            <Sparkles className="h-4 w-4 text-accent-soft" aria-hidden="true" />
          </div>
          <p className="mt-2 text-sm font-medium text-strong">
            {activeAdvice
              ? tx(locale, "Strategi AI sudah siap dibaca", "AI strategy is ready to view")
              : tx(locale, "Dapatkan strategi & cek izin usaha", "Get strategy & check business permits")}
          </p>
          <button
            type="button"
            onClick={() => handleTabChange("advisor")}
            className="mt-3 inline-flex h-8 w-fit items-center gap-1.5 rounded-full bg-accent px-3.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <span>
              {activeAdvice
                ? tx(locale, "Lihat Saran AI", "View AI Advice")
                : tx(locale, "Tanya AI Advisor", "Ask AI Advisor")}
            </span>
          </button>
        </div>
      </section>

      <PillTabs
        tabs={tabs}
        active={activeTab}
        onChange={handleTabChange}
        label={tx(locale, "Bagian laporan analisis", "Analysis report sections")}
        className="mt-7"
      />

      <div
        key={activeTab}
        role="tabpanel"
        className={cn("mt-5", tabDir === "next" ? "animate-tab-next" : "animate-tab-prev")}
      >
        {activeTab === "peta" && (
          <div className="space-y-5">
            {/* Category Filter Chips + Legend */}
            <div className="mercury-card rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-strong">
                  <Layers className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                  <span>{tx(locale, "Filter Kategori & Layer Peta", "Category Filter & Map Layers")}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-strong/70" />
                    OSM
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-surface" />
                    Manual
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {scores.categories
                  .filter((c) => c.competitorCount > 0 || c.category === targetCategory)
                  .sort((a, b) => b.competitorCount - a.competitorCount)
                  .map(({ category: cat, competitorCount: count }) => {
                    const meta = CATEGORY_META[cat];
                    const active = activeCategories.has(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategoryFilter(cat)}
                        aria-pressed={active}
                        className={cn(
                          "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                          active
                            ? "border-line/20 bg-raised text-strong shadow-2xs"
                            : "border-line/10 bg-raised text-muted opacity-60",
                        )}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span>{meta.shortLabel}</span>
                        <span className="tabular-nums text-muted">({count})</span>
                      </button>
                    );
                  })}

                <button
                  type="button"
                  onClick={() => setShowDemandPoints((prev) => !prev)}
                  aria-pressed={showDemandPoints}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                    showDemandPoints
                      ? "border-accent/40 bg-accent/20 text-accent-soft"
                      : "border-line/10 bg-raised text-muted",
                  )}
                >
                  <span>
                    {tx(locale, "Sumber Permintaan", "Demand Drivers")} ({scores.demandPoints.length})
                  </span>
                </button>
              </div>
            </div>

            {/* Interactive Leaflet Map */}
            <CompetitorMap
              center={{ lat: report.lat, lng: report.lng }}
              radiusKm={report.radiusKm}
              competitors={scores.competitors}
              demandPoints={scores.demandPoints}
              activeCategories={activeCategories}
              showDemandPoints={showDemandPoints}
              pickMode={pickMode}
              pickedCoords={pickedCoords}
              onMapPick={(nextLat, nextLng) => setPickedCoords({ lat: nextLat, lng: nextLng })}
              onSelectCompetitor={(comp) => setSelectedCompetitor(comp)}
            />

            {/* 3D Competitor Spotlight Card on Marker Click */}
            {selectedCompetitor && (
              <CompetitorSpotlight3D
                competitor={selectedCompetitor}
                radiusKm={report.radiusKm}
                onClose={() => setSelectedCompetitor(null)}
              />
            )}

            {/* Manual Competitor Form & List */}
            <ManualCompetitorPanel
              reportId={report.id}
              defaultCategory={targetCategory}
              center={{ lat: report.lat, lng: report.lng }}
              manualCompetitors={manualCompetitors}
              pickMode={pickMode}
              pickedCoords={pickedCoords}
              onTogglePickMode={setPickMode}
              onUpdated={handleManualCompetitorsUpdated}
            />
          </div>
        )}

        {activeTab === "skor" && (
          <ScoreChartsAndRanking
            scores={scores}
            targetCategory={targetCategory}
            onSelectCategory={(cat) => setCategoryOverride(cat)}
          />
        )}

        {activeTab === "simulasi" && (
          <BreakEvenSimulator
            initialInput={extras.simulationInput}
            initialResult={extras.simulationResult}
            defaultModal={report.businessPlan?.modal}
            onSimulated={handleSimulated}
          />
        )}

        {activeTab === "advisor" && (
          <div className="space-y-6">
            <AiAdvisorPanel
              key={`${report.id}-${scores.totalBusinesses}-${manualCompetitors.length}`}
              reportId={report.id}
              targetCategory={targetCategory}
              businessPlan={report.businessPlan}
              simulationInput={extras.simulationInput}
              initialAdvice={activeAdvice}
              initialProvider={adviceProvider}
              initialCached={adviceCached}
              onAdviceReceived={handleAdviceReceived}
            />

            <PermitChecklist
              category={targetCategory}
              onChangeCategory={setCategoryOverride}
              checkedMap={extras.checkedPermits ?? {}}
              onToggleItem={handleTogglePermit}
            />
          </div>
        )}
      </div>
    </main>
  );
}
