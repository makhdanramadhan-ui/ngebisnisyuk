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
import {
  appendAnalysisHistory,
  type AnalysisHistoryEntry,
} from "@/lib/client/analysisHistory";
import { AnalysisHistoryPanel } from "@/components/report/AnalysisHistoryPanel";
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
import { tx, useLocale } from "@/lib/client/locale";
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
import {
  buildPresentationSlides,
  PresentModeButton,
} from "@/components/report/PresentModeButton";
import { SharePlanControl } from "@/components/share/SharePlanControl";
import { PermitChecklist } from "@/components/report/PermitChecklist";
import { ScoreChartsAndRanking } from "@/components/report/ScoreChartsAndRanking";
import { CategoryOptions } from "@/components/ui/CategoryOptions";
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

type OfflinePreviewSection =
  "skor" | "peringkat" | "bep" | "peta" | "komposisi" | "sensitivitas" | "advisor";

const OFFLINE_MODAL_TABS: readonly ChartSectionTab[] = [
  { id: "skor", label: "Skor Lokasi" },
  { id: "peringkat", label: "Peringkat Kategori" },
  { id: "bep", label: "Kurva & Simulator BEP" },
  { id: "peta", label: "Peta & +Kompetitor" },
  { id: "komposisi", label: "Komposisi Pasar POI" },
  { id: "sensitivitas", label: "Sensitivitas Arus Kas" },
  { id: "advisor", label: "AI Advisor & Izin" },
];

const BAR_COLORS = ["#5266EB", "#77C599", "#FC9B6F", "#77BECF", "#9CB4E8", "#FC92B4"] as const;

export function OfflineAnalyticsBoard({ reportId }: { reportId: string }) {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["report", reportId],
    queryFn: () => fetchReport(reportId),
  });

  const [scoresOverride, setScoresOverride] = useState<ScoringResult | null>(null);
  const [manualOverride, setManualOverride] = useState<ManualCompetitorItem[] | null>(null);
  const [categoryOverride, setCategoryOverride] = useState<BusinessCategory | null>(null);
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

  const targetCategory =
    categoryOverride ?? resolveCanonicalCategory(data?.report.businessPlan?.jenis) ?? "kafe";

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
    return buildOfflineSensitivityScenarios(extras.simulationInput);
  }, [extras.simulationInput]);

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
    return buildOfflineMarketDonut(scores.categories, scores.totalBusinesses);
  }, [scores]);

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
    const prevCount = scores?.competitors.length ?? 0;
    const nextCount = nextScores.competitors.length;
    const targetScore =
      nextScores.categories.find((c) => c.category === targetCategory)?.score ?? null;
    const nextHistory = appendAnalysisHistory(extras.analysisHistory, {
      event: nextCount >= prevCount ? "competitor_added" : "competitor_removed",
      score: targetScore,
      competitorCount: nextCount,
      detail: tx(
        locale,
        `Kompetitor lokasi diperbarui (${nextCount} total)`,
        `Location competitors updated (${nextCount} total)`,
      ),
    });
    setScoresOverride(nextScores);
    setManualOverride(nextManualList);
    setSelectedCompetitor(null);
    setAdviceOverride(null);
    updateReportExtras(reportId, {
      simulationAdvice: undefined,
      analysisHistory: nextHistory,
    });
    void patchReport(reportId, {
      extras: { ...getReportExtras(reportId), analysisHistory: nextHistory },
    }).catch(() => {});
    void queryClient.invalidateQueries({ queryKey: ["report", reportId] });
  }

  function handleSimulated(input: BreakEvenInput, result: BreakEvenResult) {
    const targetScore =
      scores?.categories.find((c) => c.category === targetCategory)?.score ?? null;
    const nextHistory = appendAnalysisHistory(extras.analysisHistory, {
      event: "bep_simulated",
      score: targetScore,
      price: input.hargaJual,
      competitorCount: scores?.competitors.length,
      detail: tx(
        locale,
        `Simulasi BEP: ${input.penjualanPerHari} unit/hr (${result.bepBulan !== null ? `${result.bepBulan} bln` : "belum BEP"})`,
        `BEP simulated: ${input.penjualanPerHari} u/day (${result.bepBulan !== null ? `${result.bepBulan} mo` : "unreached"})`,
      ),
    });
    updateReportExtras(reportId, {
      simulationInput: input,
      simulationResult: result,
      analysisHistory: nextHistory,
    });
    void patchReport(reportId, {
      extras: {
        ...getReportExtras(reportId),
        simulationInput: input,
        simulationResult: result,
        analysisHistory: nextHistory,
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
        <span>Memuat grafik analitik lokasi...</span>
      </div>
    );
  }

  if (error || !data || !scores) {
    const is404 = error instanceof ApiClientError && error.status === 404;
    return (
      <div className="mercury-card rounded-3xl p-8 text-center">
        <h2 className="text-lg font-medium text-strong">
          {is404 ? "Laporan tidak ditemukan" : "Gagal memuat analisis lokasi"}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {error instanceof Error ? error.message : "Terjadi kesalahan saat membaca data."}
        </p>
        <Link
          href="/planning/offline"
          className="mercury-btn-primary mt-5 inline-flex h-10 items-center rounded-4xl px-5 text-sm font-medium"
        >
          Analisis Lokasi Baru
        </Link>
      </div>
    );
  }

  const report = data.report;
  const displayAddress = report.address || `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`;
  const targetTone = getScoreTone(targetCategoryData?.score ?? null, targetCategoryData?.label);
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
      title: `Skor Peluang - ${CATEGORY_META[targetCategory].label}`,
      subtitle: `${displayAddress} · Radius ${report.radiusKm} km`,
    },
    peringkat: {
      title: "Peringkat Kategori & Penjelasan Skor",
      subtitle: "Bandingkan 8 kategori UMKM di koordinat yang dipilih beserta rumus skoringnya",
    },
    bep: {
      title: "Kurva Arus Kas 12 Bulan & Simulator BEP",
      subtitle:
        "Masukkan modal dan target penjualan harian Anda untuk menghitung titik impas nyata",
    },
    peta: {
      title: `Peta Persaingan & 3D Spotlight (Radius ${report.radiusKm} km)`,
      subtitle: `${scores.totalBusinesses} bisnis terdeteksi (${osmCount} OSM, ${manualCount} Manual)`,
    },
    komposisi: {
      title: "Distribusi Porsi Pasar & Faktor Permintaan",
      subtitle: `Total ${scores.totalBusinesses} pelaku usaha dan ${scores.demandPoints.length} fasilitas pendorong`,
    },
    sensitivitas: {
      title: "Sensitivitas Arus Kas & Proyeksi Laba",
      subtitle: "Perbandingan skenario pesimis, target, dan optimis berdasarkan data BEP Anda",
    },
    advisor: {
      title: "AI Business Advisor & Checklist Izin Usaha",
      subtitle: `Strategi berbasis angka terhitung dan persiapan legalitas ${CATEGORY_META[targetCategory].label}`,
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
              `Keyakinan data ${scores.confidence.level}: ${scores.totalBusinesses} POI terdeteksi pada radius ${report.radiusKm} km (${formatNumber(scores.confidence.scaledCount, 1, locale)}/km²). Tinggi ≥25, Sedang 8–24, Rendah <8.`,
              `Data confidence ${scores.confidence.level}: ${scores.totalBusinesses} POIs detected within ${report.radiusKm} km (${formatNumber(scores.confidence.scaledCount, 1, locale)}/km²). High ≥25, Medium 8–24, Low <8.`,
            )}
            className="rounded-full border border-line/12 bg-surface px-3 py-1 tabular-nums"
          >
            Radius {report.radiusKm} km · {scores.totalBusinesses} POI ·{" "}
            {tx(locale, "Keyakinan", "Confidence")}: {scores.confidence.level}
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
          <select
            aria-label="Ganti kategori fokus"
            value={targetCategory}
            onChange={(e) => setCategoryOverride(e.target.value as BusinessCategory)}
            className="h-9 rounded-full border border-line/12 bg-surface px-3.5 text-xs font-medium text-strong focus-visible:outline-2 focus-visible:outline-accent-soft"
          >
            <CategoryOptions labelPrefix="Fokus: " />
          </select>

          <SharePlanControl planType="offline" sourceId={reportId} />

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
                      ? `Target ${extras.simulationInput.penjualanPerHari} unit/hr`
                      : undefined
                  }
                  pessimisticLegend={
                    extras.simulationInput
                      ? `Pesimis ${Math.round(extras.simulationInput.penjualanPerHari * 0.6)} unit/hr`
                      : undefined
                  }
                />
              </ChartCardButton>
            </div>

            {/* L4: Spatial Scatter Plot */}
            <div className="min-w-0 md:col-span-5">
              <ChartCardButton
                title={`Peta Sebaran Radius ${report.radiusKm} km`}
                subtitle={`${scores.totalBusinesses} usaha · ${formatNumber(targetCategoryData?.densityPerKm2 ?? 0, 1)}/km²`}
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
              title="Distribusi Porsi Pasar POI"
              subtitle={`${scores.totalBusinesses} usaha aktif di radius ${report.radiusKm} km`}
              onOpen={() => setPreviewSection("komposisi")}
            >
              <DonutCompositionChart
                segments={donutSegments}
                centerValue={String(scores.totalBusinesses)}
                centerLabel="Total POI"
              />
            </ChartCardButton>
          </div>

          {/* R-Tall: Bullets + AI Advisor (Spans 2 rows on md+) */}
          <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
            <ChartCardButton
              title="AI Advisor & Indeks Kesiapan"
              subtitle="Kelayakan lokasi, izin & ringkasan strategi"
              className="h-full"
              onOpen={() => setPreviewSection("advisor")}
            >
              <ReadinessAiTallCard
                advice={activeAdvice}
                permitsSummary={
                  permitItems.length > 0 ? `${completedPermits}/${permitItems.length} izin` : "Izin"
                }
                bullets={[
                  {
                    label: "Peluang Kategori",
                    pct: targetCategoryData?.score ?? Math.min(100, demandCoveragePct),
                    color: "#77C599",
                  },
                  {
                    label: "Kelengkapan Data",
                    pct: confidencePct,
                    color: "#5266EB",
                  },
                  {
                    label: "Kesiapan Izin",
                    pct: permitPct,
                    color: "#77BECF",
                  },
                  {
                    label: "Proyeksi BEP",
                    pct: bepHealthPct,
                    color: "#FC9B6F",
                  },
                ]}
              />
            </ChartCardButton>
          </div>

          {/* R-Bottom: Grouped Column Sensitivity / Category Comparison */}
          <div className="min-w-0 md:col-start-1 md:row-start-2">
            <ChartCardButton
              title={
                sensitivityScenarios ? "Sensitivitas Omzet vs Biaya" : "Permintaan vs Kompetitor"
              }
              subtitle={
                sensitivityScenarios
                  ? "Proyeksi bulanan 3 skenario penjualan"
                  : "Perbandingan 3 kategori teratas (klik untuk BEP)"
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
                        { key: "a", label: "Omzet", color: "#5266EB" },
                        { key: "b", label: "Biaya", color: "#FC9B6F" },
                        { key: "c", label: "Laba Bersih", color: "#77C599" },
                      ]
                    : [
                        { key: "a", label: "Permintaan", color: "#5266EB" },
                        { key: "b", label: "Kompetitor", color: "#FC9B6F" },
                        { key: "c", label: "Skor", color: "#77C599" },
                      ]
                }
              />
            </ChartCardButton>
          </div>
        </div>
      </div>

      <AnalysisHistoryPanel
        entries={
          extras.analysisHistory ??
          ((report.extras as { analysisHistory?: AnalysisHistoryEntry[] } | undefined)
            ?.analysisHistory ??
            [])
        }
        createdAt={report.createdAt}
        initialScore={targetCategoryData?.score ?? null}
        initialCompetitorCount={scores.competitors.length}
      />

      {/* FULL INTERACTIVE PREVIEW MODAL ON CARD CLICK */}
      <ChartPreviewModal
        open={previewSection !== null}
        title={previewSection ? modalTitleMap[previewSection].title : ""}
        subtitle={previewSection ? modalTitleMap[previewSection].subtitle : ""}
        tabs={OFFLINE_MODAL_TABS}
        activeTab={previewSection ?? "skor"}
        onSelectTab={(tab) => setPreviewSection(tab as OfflinePreviewSection)}
        onClose={() => setPreviewSection(null)}
      >
        {(previewSection === "skor" || previewSection === "peringkat") && (
          <ScoreChartsAndRanking
            scores={scores}
            targetCategory={targetCategory}
            onSelectCategory={(cat) => setCategoryOverride(cat)}
          />
        )}

        {(previewSection === "bep" || previewSection === "sensitivitas") && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="mercury-card rounded-3xl p-5">
                <h3 className="text-base font-medium text-strong">
                  Kurva Arus Kas Kumulatif (12 Bulan)
                </h3>
                <p className="mb-3 mt-0.5 text-xs text-muted">
                  Diperbarui otomatis setiap kali Anda menghitung simulasi BEP di bawah ini.
                </p>
                <CumulativeBepAreaChart series={cashflowSeries} />
              </div>

              <div className="mercury-card rounded-3xl p-5">
                <h3 className="text-base font-medium text-strong">
                  Perbandingan Skenario Volume Penjualan
                </h3>
                <p className="mb-3 mt-0.5 text-xs text-muted">
                  Membandingkan 60% (pesimis), 100% (target Anda), dan 140% (optimis).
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
                          { key: "a", label: "Omzet", color: "#5266EB" },
                          { key: "b", label: "Biaya", color: "#FC9B6F" },
                          { key: "c", label: "Laba Bersih", color: "#77C599" },
                        ]
                      : [
                          { key: "a", label: "Permintaan", color: "#5266EB" },
                          { key: "b", label: "Kompetitor", color: "#FC9B6F" },
                          { key: "c", label: "Skor", color: "#77C599" },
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
                  <span>Filter Kategori &amp; Layer Peta</span>
                </div>
                <span className="text-[11px] text-muted">
                  Klik marker pada peta untuk membuka pratinjau 3D kompetitor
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
                  <span>Sumber Permintaan ({scores.demandPoints.length})</span>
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
                  Porsi Kategori di Sekitar Lokasi
                </h3>
                <p className="mb-4 mt-0.5 text-xs text-muted">
                  Persentase pelaku usaha dalam radius {report.radiusKm} km.
                </p>
                <DonutCompositionChart
                  segments={donutSegments}
                  centerValue={String(scores.totalBusinesses)}
                  centerLabel="Total POI"
                />
              </div>

              <div className="mercury-card rounded-3xl p-5 lg:col-span-7">
                <h3 className="text-base font-medium text-strong">
                  Rincian 6 Faktor Permintaan ({CATEGORY_META[targetCategory].label})
                </h3>
                <p className="mb-4 mt-0.5 text-xs text-muted">
                  Jumlah fasilitas pendorong terdekat beserta bobot kontribusinya.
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
                          {factor.count} titik · bobot {factor.weight}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-accent-soft">
                        +{formatNumber(factor.contribution, 1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <ScoreChartsAndRanking
              scores={scores}
              targetCategory={targetCategory}
              onSelectCategory={(cat) => setCategoryOverride(cat)}
            />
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
              onChangeCategory={setCategoryOverride}
              checkedMap={checkedPermitsMap}
              onToggleItem={handleTogglePermit}
            />
          </div>
        )}
      </ChartPreviewModal>
    </div>
  );
}
