"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ExternalLink, Layers, Loader2 } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { AiAdvice } from "@/lib/ai/advisor";
import {
  ApiClientError,
  fetchPermits,
  fetchReport,
  patchReport,
  type ManualCompetitorItem,
} from "@/lib/client/api";
import { BUSINESS_CATEGORIES, CATEGORY_META } from "@/lib/client/constants";
import {
  cn,
  formatCompactIdr,
  formatDateId,
  formatNumber,
  formatRupiah,
  getScoreTone,
  resolveCanonicalCategory,
} from "@/lib/client/format";
import { tx, useLocale, type Locale } from "@/lib/client/locale";
import {
  getReportExtras,
  getServerReportExtras,
  saveReportHistoryItem,
  subscribeStorage,
  updateReportExtras,
} from "@/lib/client/storage";
import type { BreakEvenInput, BreakEvenResult } from "@/lib/finance/breakEven";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";
import { AiAdvisorPanel } from "@/components/report/AiAdvisorPanel";
import { BreakEvenSimulator } from "@/components/report/BreakEvenSimulator";
import type { SelectedCompetitor } from "@/components/report/CompetitorMap";
import { ManualCompetitorPanel } from "@/components/report/ManualCompetitorPanel";
import { SharePlanControl } from "@/components/share/SharePlanControl";
import { PermitChecklist } from "@/components/report/PermitChecklist";
import { ScoreChartsAndRanking } from "@/components/report/ScoreChartsAndRanking";
import { ChartPreviewModal, type ChartSectionTab } from "./ChartPreviewModal";
import {
  ChartCardButton,
  CumulativeBepAreaChart,
  DonutCompositionChart,
  HorizontalRankingChart,
  RadialScoreGaugeChart,
  ReadinessAiTallCard,
  SensitivityColumnsChart,
  SpatialRadiusScatterChart,
} from "./DashboardCharts";
import {
  buildCumulativeCashflowSeries,
  buildOfflineMarketDonut,
  buildOfflineSensitivityScenarios,
  buildSpatialScatterPoints,
} from "./chartMath";
import { DASHBOARD_CHART_COLORS, DASHBOARD_SERIES_COLORS } from "./dashboardPalette";

function MapLoading() {
  const { locale } = useLocale();
  return (
    <div className="flex h-[380px] w-full items-center justify-center rounded-2xl border border-line/12 bg-raised text-sm text-muted sm:h-[460px]">
      {tx(locale, "Memuat peta persaingan...", "Loading competition map...")}
    </div>
  );
}

const CompetitorMap = dynamic(
  () => import("@/components/report/CompetitorMap").then((mod) => mod.CompetitorMap),
  {
    ssr: false,
    loading: () => <MapLoading />,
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

type OfflinePreviewSection =
  "skor" | "peringkat" | "bep" | "peta" | "komposisi" | "sensitivitas" | "advisor";

const BAR_COLORS = DASHBOARD_CHART_COLORS;

function translateConfidenceLevel(level: string, locale: Locale): string {
  if (locale === "id") return level;
  const map: Record<string, string> = {
    Rendah: "Low",
    Sedang: "Medium",
    Tinggi: "High",
  };
  return map[level] ?? level;
}

export function OfflineAnalyticsBoard({ reportId }: { reportId: string }) {
  const { locale } = useLocale();
  const offlineModalTabs: readonly ChartSectionTab[] = [
    { id: "skor", label: tx(locale, "Skor Lokasi", "Location Score") },
    { id: "peringkat", label: tx(locale, "Peringkat Kategori", "Category Ranking") },
    { id: "bep", label: tx(locale, "Kurva & Simulator BEP", "BEP Curve & Simulator") },
    { id: "peta", label: tx(locale, "Peta & +Kompetitor", "Map & +Competitor") },
    { id: "komposisi", label: tx(locale, "Komposisi Pasar POI", "POI Market Composition") },
    { id: "sensitivitas", label: tx(locale, "Sensitivitas Arus Kas", "Cashflow Sensitivity") },
    { id: "advisor", label: tx(locale, "AI Advisor & Izin", "AI Advisor & Permits") },
  ];
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["report", reportId],
    queryFn: () => fetchReport(reportId),
  });

  const [scoresOverride, setScoresOverride] = useState<ScoringResult | null>(null);
  const [manualOverride, setManualOverride] = useState<ManualCompetitorItem[] | null>(null);
  const [previewSection, setPreviewSection] = useState<OfflinePreviewSection | null>(null);

  const [activeCategories, setActiveCategories] = useState<Set<BusinessCategory>>(
    () => new Set(BUSINESS_CATEGORIES),
  );
  const [showDemandPoints, setShowDemandPoints] = useState(true);
  const [pickMode, setPickMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedCompetitor, setSelectedCompetitor] = useState<SelectedCompetitor | null>(null);

  const getExtrasSnapshot = useCallback(() => getReportExtras(reportId), [reportId]);
  const extras = useSyncExternalStore(subscribeStorage, getExtrasSnapshot, getServerReportExtras);

  const [adviceOverride, setAdviceOverride] = useState<{
    advice: AiAdvice;
    provider: "groq" | "gemini" | null;
    cached: boolean;
  } | null>(null);

  const targetCategory = resolveCanonicalCategory(data?.report.businessPlan?.jenis) ?? "kafe";

  const { data: permitsData } = useQuery({
    queryKey: ["permits", targetCategory],
    queryFn: () => fetchPermits(targetCategory),
  });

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

  const sortedCategories = useMemo(() => {
    if (!scores) return [];
    return [...scores.categories].sort((a, b) => {
      if (a.score !== null && b.score !== null) return b.score - a.score;
      if (a.score !== null) return -1;
      if (b.score !== null) return 1;
      return b.ratio - a.ratio;
    });
  }, [scores]);

  const targetCategoryData = useMemo(
    () => scores?.categories.find((c) => c.category === targetCategory) ?? null,
    [scores, targetCategory],
  );

  const targetRank = useMemo(() => {
    const idx = sortedCategories.findIndex((c) => c.category === targetCategory);
    return idx >= 0 ? idx + 1 : null;
  }, [sortedCategories, targetCategory]);

  const cashflowSeries = useMemo(() => {
    if (!extras.simulationInput || !extras.simulationResult) return null;
    return buildCumulativeCashflowSeries({
      modalAwal: extras.simulationInput.modalAwal,
      labaBersihBulanan: extras.simulationResult.labaBersihBulanan,
    });
  }, [extras.simulationInput, extras.simulationResult]);

  const sensitivityScenarios = useMemo(() => {
    if (!extras.simulationInput) return null;
    return buildOfflineSensitivityScenarios(extras.simulationInput, locale);
  }, [extras.simulationInput, locale]);

  const spatialPoints = useMemo(() => {
    if (!scores) return [];
    return buildSpatialScatterPoints({
      center: scores.point,
      radiusKm: scores.radiusKm,
      competitors: scores.competitors,
      demandPoints: scores.demandPoints,
    });
  }, [scores]);

  const donutSegments = useMemo(() => {
    if (!scores) return [];
    return buildOfflineMarketDonut(scores.categories, scores.totalBusinesses, locale);
  }, [scores, locale]);

  function toggleCategoryFilter(cat: BusinessCategory) {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }

  function handleManualCompetitorsUpdated(
    nextScores: ScoringResult,
    nextManualList: ManualCompetitorItem[],
  ) {
    setScoresOverride(nextScores);
    setManualOverride(nextManualList);
    setSelectedCompetitor(null);
    setAdviceOverride(null);
    updateReportExtras(reportId, {
      simulationAdvice: undefined,
    });
    void patchReport(reportId, {
      extras: { ...getReportExtras(reportId), simulationAdvice: undefined },
    }).catch(() => {});
    void queryClient.invalidateQueries({ queryKey: ["report", reportId] });
  }

  function handleSimulated(input: BreakEvenInput, result: BreakEvenResult) {
    updateReportExtras(reportId, {
      simulationInput: input,
      simulationResult: result,
    });
    void patchReport(reportId, {
      extras: {
        ...getReportExtras(reportId),
        simulationInput: input,
        simulationResult: result,
      },
    }).catch(() => {});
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
    updateReportExtras(reportId, {
      checkedPermits: {
        ...(extras.checkedPermits ?? {}),
        [key]: checked,
      },
    });
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>
          {tx(locale, "Memuat grafik analitik lokasi...", "Loading location analytics charts...")}
        </span>
      </div>
    );
  }

  if (error || !data || !scores) {
    const is404 = error instanceof ApiClientError && error.status === 404;
    return (
      <div className="mercury-card rounded-3xl p-8 text-center">
        <h2 className="text-lg font-medium text-strong">
          {is404
            ? tx(locale, "Laporan tidak ditemukan", "Report not found")
            : tx(locale, "Gagal memuat analisis lokasi", "Failed to load location analysis")}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {error instanceof Error
            ? error.message
            : tx(
                locale,
                "Terjadi kesalahan saat membaca data.",
                "An error occurred while reading data.",
              )}
        </p>
        <Link
          href="/planning/offline"
          className="mercury-btn-primary mt-5 inline-flex h-10 items-center rounded-4xl px-5 text-sm font-medium"
        >
          {tx(locale, "Analisis Lokasi Baru", "New Location Analysis")}
        </Link>
      </div>
    );
  }

  const report = data.report;
  const displayAddress = report.address || `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`;
  const targetTone = getScoreTone(
    targetCategoryData?.score ?? null,
    targetCategoryData?.label,
    locale,
  );
  const topThreeMini = sortedCategories.slice(0, 3).map((cat) => ({
    label: CATEGORY_META[cat.category].shortLabel,
    value: cat.score !== null ? cat.score : Math.round(cat.ratio * 10),
    highlight: cat.category === targetCategory,
  }));

  const hasCalibratedScores = sortedCategories.some((c) => c.score !== null);
  const barItems = sortedCategories.slice(0, 6).map((cat, idx) => ({
    id: cat.category,
    label: CATEGORY_META[cat.category].shortLabel,
    value: cat.score !== null ? cat.score : Number(cat.ratio.toFixed(1)),
    maxValue: hasCalibratedScores ? 100 : Math.max(10, Math.ceil(sortedCategories[0]?.ratio ?? 10)),
    color: BAR_COLORS[idx % BAR_COLORS.length],
    highlight: cat.category === targetCategory,
  }));

  const permitItems = permitsData?.items ?? [];
  const checkedPermitsMap = extras.checkedPermits ?? {};
  const completedPermits = permitItems.filter(
    (item) => checkedPermitsMap[`${targetCategory}:${item.nama}`],
  ).length;
  const permitPct =
    permitItems.length > 0 ? Math.round((completedPermits / permitItems.length) * 100) : 0;

  const confidencePct =
    scores.confidence.level === "Tinggi" ? 90 : scores.confidence.level === "Sedang" ? 68 : 38;
  const demandCoveragePct = Math.min(
    100,
    Math.round(((targetCategoryData?.demand ?? 0) / 25) * 100),
  );
  const bepHealthPct = extras.simulationResult
    ? extras.simulationResult.status === "untung"
      ? 85
      : extras.simulationResult.status === "impas"
        ? 55
        : 25
    : 20;

  const osmCount = scores.competitors.filter((c) => !c.isManual).length;
  const manualCount = scores.competitors.filter((c) => c.isManual).length;

  const sensitivityDisplayGroups = sensitivityScenarios
    ? sensitivityScenarios.map((s) => ({
        label: s.label,
        highlight: s.isTarget,
        callout:
          s.isTarget && s.labaBersih !== 0
            ? formatCompactIdr(s.labaBersih, locale, {
                unit: "m",
                maxFractionDigits: 1,
                signed: true,
              })
            : undefined,
        a: s.omzet,
        b: s.totalBiaya,
        c: Math.max(0, s.labaBersih),
      }))
    : sortedCategories.slice(0, 3).map((cat) => ({
        label: CATEGORY_META[cat.category].shortLabel,
        highlight: cat.category === targetCategory,
        callout: cat.score !== null ? String(cat.score) : undefined,
        a: Math.round(cat.demand * 10),
        b: cat.competitorCount * 10,
        c: cat.score ?? Math.round(cat.ratio * 10),
      }));

  const modalTitleMap: Record<OfflinePreviewSection, { title: string; subtitle: string }> = {
    skor: {
      title: tx(
        locale,
        `Skor Peluang - ${CATEGORY_META[targetCategory].label}`,
        `Opportunity Score - ${CATEGORY_META[targetCategory].label}`,
      ),
      subtitle: tx(
        locale,
        `${displayAddress} · Radius ${report.radiusKm} km`,
        `${displayAddress} · Radius ${report.radiusKm} km`,
      ),
    },
    peringkat: {
      title: tx(
        locale,
        "Peringkat Kategori & Penjelasan Skor",
        "Category Ranking & Score Explanation",
      ),
      subtitle: tx(
        locale,
        "Bandingkan 8 kategori UMKM di koordinat yang dipilih beserta rumus skoringnya",
        "Compare 8 MSME categories at the selected coordinates and their scoring formula",
      ),
    },
    bep: {
      title: tx(
        locale,
        "Kurva Arus Kas 12 Bulan & Simulator BEP",
        "12-Month Cashflow Curve & BEP Simulator",
      ),
      subtitle: tx(
        locale,
        "Masukkan modal dan target penjualan harian Anda untuk menghitung titik impas nyata",
        "Enter your capital and daily sales target to calculate the real break-even point",
      ),
    },
    peta: {
      title: tx(
        locale,
        `Peta Persaingan & 3D Spotlight (Radius ${report.radiusKm} km)`,
        `Competition Map & 3D Spotlight (Radius ${report.radiusKm} km)`,
      ),
      subtitle: tx(
        locale,
        `${scores.totalBusinesses} bisnis terdeteksi (${osmCount} OSM, ${manualCount} Manual)`,
        `${scores.totalBusinesses} businesses detected (${osmCount} OSM, ${manualCount} Manual)`,
      ),
    },
    komposisi: {
      title: tx(
        locale,
        "Distribusi Porsi Pasar & Faktor Permintaan",
        "Market Share Distribution & Demand Factors",
      ),
      subtitle: tx(
        locale,
        `Total ${scores.totalBusinesses} pelaku usaha dan ${scores.demandPoints.length} fasilitas pendorong`,
        `${scores.totalBusinesses} businesses and ${scores.demandPoints.length} demand drivers in total`,
      ),
    },
    sensitivitas: {
      title: tx(
        locale,
        "Sensitivitas Arus Kas & Proyeksi Laba",
        "Cashflow Sensitivity & Profit Projection",
      ),
      subtitle: tx(
        locale,
        "Perbandingan skenario pesimis, target, dan optimis berdasarkan data BEP Anda",
        "Pessimistic, target, and optimistic scenario comparison based on your BEP data",
      ),
    },
    advisor: {
      title: tx(
        locale,
        "AI Business Advisor & Checklist Izin Usaha",
        "AI Business Advisor & Business Permit Checklist",
      ),
      subtitle: tx(
        locale,
        `Strategi berbasis angka terhitung dan persiapan legalitas ${CATEGORY_META[targetCategory].label}`,
        `Strategy based on calculated numbers and ${CATEGORY_META[targetCategory].label} legal preparation`,
      ),
    },
  };

  return (
    <div className="space-y-4">
      {/* Compact Workspace Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded-full border border-line/12 bg-surface px-3 py-1 font-medium text-body">
            {CATEGORY_META[targetCategory].label}
          </span>
          <span
            title={tx(
              locale,
              `Keyakinan data ${translateConfidenceLevel(scores.confidence.level, locale)}: ${scores.totalBusinesses} POI terdeteksi pada radius ${report.radiusKm} km (${formatNumber(scores.confidence.scaledCount, 1, locale)}/km²). Tinggi ≥25, Sedang 8–24, Rendah <8.`,
              `Data confidence ${translateConfidenceLevel(scores.confidence.level, locale)}: ${scores.totalBusinesses} POIs detected within ${report.radiusKm} km (${formatNumber(scores.confidence.scaledCount, 1, locale)}/km²). High ≥25, Medium 8–24, Low <8.`,
            )}
            className="rounded-full border border-line/12 bg-surface px-3 py-1 tabular-nums"
          >
            Radius {report.radiusKm} km · {scores.totalBusinesses} POI ·{" "}
            {tx(locale, "Keyakinan", "Confidence")}:{" "}
            {translateConfidenceLevel(scores.confidence.level, locale)}
          </span>
          {report.osmMeta && (
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-[11px]",
                report.osmMeta.isStale
                  ? "border-warning/30 bg-warning-strong/15 text-warning"
                  : "border-line/12 bg-surface text-muted",
              )}
            >
              {report.osmMeta.dataSource === "overpass"
                ? "OSM Live"
                : report.osmMeta.dataSource === "cache"
                  ? "OSM Cache"
                  : `Snapshot${report.osmMeta.snapshotName ? `: ${report.osmMeta.snapshotName}` : ""}`}
              {report.osmMeta.fetchedAt
                ? ` · ${formatDateId(report.osmMeta.fetchedAt, locale)}`
                : ""}
              {report.osmMeta.isStale ? tx(locale, " (Perlu segar)", " (Stale)") : ""}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SharePlanControl planType="offline" sourceId={reportId} />

          <Link
            href={`/laporan/${reportId}`}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium"
          >
            <span>{tx(locale, "Laporan Penuh", "Full Report")}</span>
            <ExternalLink className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          </Link>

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

      {scores.confidence.level === "Rendah" && (
        <div
          role="status"
          className="flex flex-col justify-between gap-2 rounded-2xl border border-warning/30 bg-warning-strong/15 px-4 py-3 text-xs text-warning sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {tx(
                locale,
                `Data OpenStreetMap masih rendah (${scores.totalBusinesses} usaha). Tambahkan kompetitor manual di sekitar lokasi agar akurasi meningkat.`,
                `OpenStreetMap data coverage is low (${scores.totalBusinesses} businesses). Add manual competitors nearby to improve accuracy.`,
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPreviewSection("peta")}
            className="shrink-0 rounded-full bg-warning-strong px-3 py-1 text-xs font-medium text-white hover:opacity-90"
          >
            {tx(locale, "Tambah di Peta", "Add on Map")}
          </button>
        </div>
      )}

      {/* 7-Chart Asymmetric Grid Matching Saved Figcraft Layout */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* LEFT ZONE (4 Charts in Asymmetric 2x2) */}
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-7">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* L1: Radial Gauge */}
            <div className="min-w-0 md:col-span-5">
              <ChartCardButton
                title={tx(locale, "Skor Peluang Lokasi", "Location Opportunity Score")}
                subtitle={`${CATEGORY_META[targetCategory].shortLabel} · Radius ${report.radiusKm} km`}
                badge={{
                  text: targetRank ? `Top #${targetRank}` : targetTone.badgeText,
                  tone:
                    targetCategoryData?.score != null && targetCategoryData.score >= 60
                      ? "success"
                      : "accent",
                }}
                highlighted
                onOpen={() => setPreviewSection("skor")}
              >
                <RadialScoreGaugeChart
                  score={targetCategoryData?.score ?? null}
                  statusLabel={targetTone.badgeText}
                  miniTitle={tx(locale, "Skor 3 Kategori Teratas", "Top 3 Category Scores")}
                  miniBars={topThreeMini}
                />
              </ChartCardButton>
            </div>

            {/* L2: Horizontal Bar Ranking */}
            <div className="min-w-0 md:col-span-7">
              <ChartCardButton
                title={tx(locale, "Peringkat Skor Kategori", "Category Score Ranking")}
                subtitle={
                  hasCalibratedScores
                    ? tx(
                        locale,
                        "Skor deterministik 0-100 di koordinat aktif",
                        "Deterministic 0-100 score at active coordinates",
                      )
                    : tx(
                        locale,
                        "Rasio permintaan vs kompetitor (belum terkalibrasi)",
                        "Demand vs competitor ratio (uncalibrated)",
                      )
                }
                badge={{
                  text: `${sortedCategories.length} ${tx(locale, "Kategori", "Categories")}`,
                  tone: "accent",
                }}
                onOpen={() => setPreviewSection("peringkat")}
              >
                <HorizontalRankingChart
                  items={barItems}
                  ticks={hasCalibratedScores ? [0, 25, 50, 75, 100] : [0, 5, 10]}
                />
              </ChartCardButton>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* L3: Cashflow & BEP Curve */}
            <div className="min-w-0 md:col-span-7">
              <ChartCardButton
                title={tx(locale, "Kurva Arus Kas & BEP 12 Bln", "12-Mo Cashflow & BEP Curve")}
                subtitle={
                  extras.simulationInput && extras.simulationResult
                    ? `${tx(locale, "Modal", "Capital")} ${formatRupiah(extras.simulationInput.modalAwal, locale)} · ${tx(locale, "Laba", "Profit")} ${formatRupiah(extras.simulationResult.labaBersihBulanan, locale)}/${tx(locale, "bln", "mo")}`
                    : tx(
                        locale,
                        "Isi target jual harian untuk proyeksi kurva BEP",
                        "Enter daily sales target for BEP curve projection",
                      )
                }
                badge={
                  extras.simulationResult
                    ? {
                        text:
                          extras.simulationResult.bepBulan !== null
                            ? `BEP ${formatNumber(extras.simulationResult.bepBulan, 1, locale)} ${tx(locale, "bln", "mo")}`
                            : tx(locale, "Belum BEP", "Not yet BEP"),
                        tone: extras.simulationResult.bepBulan !== null ? "success" : "warning",
                      }
                    : { text: tx(locale, "Hitung BEP", "Calculate BEP"), tone: "neutral" }
                }
                onOpen={() => setPreviewSection("bep")}
              >
                <CumulativeBepAreaChart
                  series={cashflowSeries}
                  targetLegend={
                    extras.simulationInput
                      ? `${tx(locale, "Target", "Target")} ${extras.simulationInput.penjualanPerHari} ${tx(locale, "unit/hr", "units/day")}`
                      : undefined
                  }
                  pessimisticLegend={
                    extras.simulationInput
                      ? `${tx(locale, "Pesimis", "Pessimistic")} ${Math.round(extras.simulationInput.penjualanPerHari * 0.6)} ${tx(locale, "unit/hr", "units/day")}`
                      : undefined
                  }
                />
              </ChartCardButton>
            </div>

            {/* L4: Spatial Scatter Plot */}
            <div className="min-w-0 md:col-span-5">
              <ChartCardButton
                title={tx(
                  locale,
                  `Peta Sebaran Radius ${report.radiusKm} km`,
                  `Radius Distribution Map ${report.radiusKm} km`,
                )}
                subtitle={tx(
                  locale,
                  `${scores.totalBusinesses} usaha · ${formatNumber(targetCategoryData?.densityPerKm2 ?? 0, 1, locale)}/km²`,
                  `${scores.totalBusinesses} businesses · ${formatNumber(targetCategoryData?.densityPerKm2 ?? 0, 1, locale)}/km²`,
                )}
                onOpen={() => setPreviewSection("peta")}
              >
                <SpatialRadiusScatterChart
                  radiusKm={report.radiusKm}
                  points={spatialPoints}
                  osmCount={osmCount}
                  manualCount={manualCount}
                  demandCount={scores.demandPoints.length}
                />
              </ChartCardButton>
            </div>
          </div>
        </div>

        {/* RIGHT ZONE (R-Top Donut + R-Bottom Sensitivity + R-Tall AI & Bullet Index) */}
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:col-span-5">
          {/* R-Top: Market Composition Donut */}
          <div className="min-w-0">
            <ChartCardButton
              title={tx(locale, "Distribusi Porsi Pasar POI", "POI Market Share Distribution")}
              subtitle={tx(
                locale,
                `${scores.totalBusinesses} usaha aktif di radius ${report.radiusKm} km`,
                `${scores.totalBusinesses} active businesses within ${report.radiusKm} km`,
              )}
              onOpen={() => setPreviewSection("komposisi")}
            >
              <DonutCompositionChart
                segments={donutSegments}
                centerValue={String(scores.totalBusinesses)}
                centerLabel={tx(locale, "Total POI", "Total POI")}
              />
            </ChartCardButton>
          </div>

          {/* R-Tall: Bullets + AI Advisor (Spans 2 rows on md+) */}
          <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
            <ChartCardButton
              title={tx(locale, "AI Advisor & Indeks Kesiapan", "AI Advisor & Readiness Index")}
              subtitle={tx(
                locale,
                "Kelayakan lokasi, izin & ringkasan strategi",
                "Location feasibility, permits & strategy summary",
              )}
              className="h-full"
              onOpen={() => setPreviewSection("advisor")}
            >
              <ReadinessAiTallCard
                advice={activeAdvice}
                permitsSummary={
                  permitItems.length > 0
                    ? `${completedPermits}/${permitItems.length} ${tx(locale, "izin", "permits")}`
                    : tx(locale, "Izin", "Permits")
                }
                bullets={[
                  {
                    label: tx(locale, "Peluang Kategori", "Category Opportunity"),
                    pct: targetCategoryData?.score ?? Math.min(100, demandCoveragePct),
                    color: DASHBOARD_SERIES_COLORS.primary,
                  },
                  {
                    label: tx(locale, "Kelengkapan Data", "Data Completeness"),
                    pct: confidencePct,
                    color: DASHBOARD_SERIES_COLORS.secondary,
                  },
                  {
                    label: tx(locale, "Kesiapan Izin", "Permit Readiness"),
                    pct: permitPct,
                    color: DASHBOARD_SERIES_COLORS.tertiary,
                  },
                  {
                    label: tx(locale, "Proyeksi BEP", "BEP Projection"),
                    pct: bepHealthPct,
                    color: DASHBOARD_SERIES_COLORS.quaternary,
                  },
                ]}
              />
            </ChartCardButton>
          </div>

          {/* R-Bottom: Grouped Column Sensitivity / Category Comparison */}
          <div className="min-w-0 md:col-start-1 md:row-start-2">
            <ChartCardButton
              title={
                sensitivityScenarios
                  ? tx(locale, "Sensitivitas Omzet vs Biaya", "Revenue vs Cost Sensitivity")
                  : tx(locale, "Permintaan vs Kompetitor", "Demand vs Competitors")
              }
              subtitle={
                sensitivityScenarios
                  ? tx(
                      locale,
                      "Proyeksi bulanan 3 skenario penjualan",
                      "Monthly projection for 3 sales scenarios",
                    )
                  : tx(
                      locale,
                      "Perbandingan 3 kategori teratas (klik untuk BEP)",
                      "Comparison of the top 3 categories (click for BEP)",
                    )
              }
              onOpen={() => setPreviewSection("sensitivitas")}
            >
              <SensitivityColumnsChart
                groups={sensitivityDisplayGroups}
                formatYTick={
                  sensitivityScenarios
                    ? (v) => formatCompactIdr(v, locale, { unit: "m", maxFractionDigits: 0 })
                    : (v) => String(Math.round(v / 10))
                }
                seriesConfig={
                  sensitivityScenarios
                    ? [
                        {
                          key: "a",
                          label: tx(locale, "Omzet", "Revenue"),
                          color: DASHBOARD_SERIES_COLORS.primary,
                        },
                        {
                          key: "b",
                          label: tx(locale, "Biaya", "Costs"),
                          color: DASHBOARD_SERIES_COLORS.tertiary,
                        },
                        {
                          key: "c",
                          label: tx(locale, "Laba Bersih", "Net Profit"),
                          color: DASHBOARD_SERIES_COLORS.secondary,
                        },
                      ]
                    : [
                        {
                          key: "a",
                          label: tx(locale, "Permintaan", "Demand"),
                          color: DASHBOARD_SERIES_COLORS.primary,
                        },
                        {
                          key: "b",
                          label: tx(locale, "Kompetitor", "Competitors"),
                          color: DASHBOARD_SERIES_COLORS.tertiary,
                        },
                        {
                          key: "c",
                          label: tx(locale, "Skor", "Score"),
                          color: DASHBOARD_SERIES_COLORS.secondary,
                        },
                      ]
                }
              />
            </ChartCardButton>
          </div>
        </div>
      </div>

      {/* FULL INTERACTIVE PREVIEW MODAL ON CARD CLICK */}
      <ChartPreviewModal
        open={previewSection !== null}
        title={previewSection ? modalTitleMap[previewSection].title : ""}
        subtitle={previewSection ? modalTitleMap[previewSection].subtitle : ""}
        tabs={offlineModalTabs}
        activeTab={previewSection ?? "skor"}
        onSelectTab={(tab) => setPreviewSection(tab as OfflinePreviewSection)}
        onClose={() => setPreviewSection(null)}
      >
        {(previewSection === "skor" || previewSection === "peringkat") && (
          <ScoreChartsAndRanking scores={scores} targetCategory={targetCategory} />
        )}

        {(previewSection === "bep" || previewSection === "sensitivitas") && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="mercury-card rounded-3xl p-5">
                <h3 className="text-base font-medium text-strong">
                  {tx(
                    locale,
                    "Kurva Arus Kas Kumulatif (12 Bulan)",
                    "Cumulative Cashflow Curve (12 Months)",
                  )}
                </h3>
                <p className="mb-3 mt-0.5 text-xs text-muted">
                  {tx(
                    locale,
                    "Diperbarui otomatis setiap kali Anda menghitung simulasi BEP di bawah ini.",
                    "Updated automatically whenever you calculate the BEP simulation below.",
                  )}
                </p>
                <CumulativeBepAreaChart series={cashflowSeries} />
              </div>

              <div className="mercury-card rounded-3xl p-5">
                <h3 className="text-base font-medium text-strong">
                  {tx(
                    locale,
                    "Perbandingan Skenario Volume Penjualan",
                    "Sales Volume Scenario Comparison",
                  )}
                </h3>
                <p className="mb-3 mt-0.5 text-xs text-muted">
                  {tx(
                    locale,
                    "Membandingkan 60% (pesimis), 100% (target Anda), dan 140% (optimis).",
                    "Comparing 60% (pessimistic), 100% (your target), and 140% (optimistic).",
                  )}
                </p>
                <SensitivityColumnsChart
                  groups={sensitivityDisplayGroups}
                  formatYTick={
                    sensitivityScenarios
                      ? (v) => formatCompactIdr(v, locale, { unit: "m", maxFractionDigits: 0 })
                      : (v) => String(Math.round(v / 10))
                  }
                  seriesConfig={
                    sensitivityScenarios
                      ? [
                          {
                            key: "a",
                            label: tx(locale, "Omzet", "Revenue"),
                            color: DASHBOARD_SERIES_COLORS.primary,
                          },
                          {
                            key: "b",
                            label: tx(locale, "Biaya", "Costs"),
                            color: DASHBOARD_SERIES_COLORS.tertiary,
                          },
                          {
                            key: "c",
                            label: tx(locale, "Laba Bersih", "Net Profit"),
                            color: DASHBOARD_SERIES_COLORS.secondary,
                          },
                        ]
                      : [
                          {
                            key: "a",
                            label: tx(locale, "Permintaan", "Demand"),
                            color: DASHBOARD_SERIES_COLORS.primary,
                          },
                          {
                            key: "b",
                            label: tx(locale, "Kompetitor", "Competitors"),
                            color: DASHBOARD_SERIES_COLORS.tertiary,
                          },
                          {
                            key: "c",
                            label: tx(locale, "Skor", "Score"),
                            color: DASHBOARD_SERIES_COLORS.secondary,
                          },
                        ]
                  }
                />
              </div>
            </div>

            <BreakEvenSimulator
              initialInput={extras.simulationInput}
              initialResult={extras.simulationResult}
              defaultModal={report.businessPlan?.modal}
              onSimulated={handleSimulated}
            />
          </div>
        )}

        {previewSection === "peta" && (
          <div className="space-y-5">
            <div className="mercury-card rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-strong">
                  <Layers className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                  <span>
                    {tx(locale, "Filter Kategori & Layer Peta", "Filter Categories & Map Layers")}
                  </span>
                </div>
                <span className="text-[11px] text-muted">
                  {tx(
                    locale,
                    "Klik marker pada peta untuk membuka pratinjau 3D kompetitor",
                    "Click a map marker to open the competitor 3D preview",
                  )}
                </span>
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
                            ? "border-line/20 bg-raised text-strong"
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
                    {tx(locale, "Sumber Permintaan", "Demand Sources")} (
                    {scores.demandPoints.length})
                  </span>
                </button>
              </div>
            </div>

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

            {selectedCompetitor && (
              <CompetitorSpotlight3D
                competitor={selectedCompetitor}
                radiusKm={report.radiusKm}
                onClose={() => setSelectedCompetitor(null)}
              />
            )}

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

        {previewSection === "komposisi" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="mercury-card rounded-3xl p-5 lg:col-span-5">
                <h3 className="text-base font-medium text-strong">
                  {tx(
                    locale,
                    "Porsi Kategori di Sekitar Lokasi",
                    "Category Share Around the Location",
                  )}
                </h3>
                <p className="mb-4 mt-0.5 text-xs text-muted">
                  {tx(
                    locale,
                    `Persentase pelaku usaha dalam radius ${report.radiusKm} km.`,
                    `Percentage of businesses within a ${report.radiusKm} km radius.`,
                  )}
                </p>
                <DonutCompositionChart
                  segments={donutSegments}
                  centerValue={String(scores.totalBusinesses)}
                  centerLabel={tx(locale, "Total POI", "Total POI")}
                />
              </div>

              <div className="mercury-card rounded-3xl p-5 lg:col-span-7">
                <h3 className="text-base font-medium text-strong">
                  {tx(
                    locale,
                    `Rincian 6 Faktor Permintaan (${CATEGORY_META[targetCategory].label})`,
                    `6 Demand Factor Details (${CATEGORY_META[targetCategory].label})`,
                  )}
                </h3>
                <p className="mb-4 mt-0.5 text-xs text-muted">
                  {tx(
                    locale,
                    "Jumlah fasilitas pendorong terdekat beserta bobot kontribusinya.",
                    "Number of nearby demand drivers and their contribution weight.",
                  )}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(targetCategoryData?.factors ?? []).map((factor) => (
                    <div
                      key={factor.source}
                      className="flex items-center justify-between rounded-2xl border border-line/10 bg-raised px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-strong">{factor.label}</p>
                        <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                          {tx(
                            locale,
                            `${factor.count} titik · bobot ${factor.weight}`,
                            `${factor.count} points · weight ${factor.weight}`,
                          )}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-accent-soft">
                        +{formatNumber(factor.contribution, 1, locale)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <ScoreChartsAndRanking scores={scores} targetCategory={targetCategory} />
          </div>
        )}

        {previewSection === "advisor" && (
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
              checkedMap={checkedPermitsMap}
              onToggleItem={handleTogglePermit}
            />
          </div>
        )}
      </ChartPreviewModal>
    </div>
  );
}
