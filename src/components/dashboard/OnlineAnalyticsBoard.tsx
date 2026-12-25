"use client";

import { AlertTriangle, Calculator, ExternalLink, Loader2, Trash2, TrendingUp } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { OnlinePdfDownloadButton } from "@/components/online/OnlinePdfDownloadButton";
import { patchOnlinePlan } from "@/lib/client/api";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ScenarioAndPricingSummary } from "@/components/finance/ScenarioAndPricingSummary";
import { cn, formatCompactIdr, formatNumber, formatRupiah } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { refreshOnlineCompetitorsAnalysis } from "@/lib/online/refreshCompetitors";
import {
  getOnlineExtras,
  updateOnlineExtras,
  type OnlineStoredExtras,
} from "@/lib/client/onlineStorage";
import { useHydrated } from "@/lib/client/useHydrated";
import type { OnlineAnalysisResult, OnlineBepResult, OnlineCompetitor } from "@/lib/online/types";
import { ChartPreviewModal, type ChartSectionTab } from "./ChartPreviewModal";
import { SharePlanControl } from "@/components/share/SharePlanControl";
import {
  ChartCardButton,
  CumulativeBepAreaChart,
  DonutCompositionChart,
  HorizontalRankingChart,
  PriceHistogramChart,
  RadialScoreGaugeChart,
  SensitivityColumnsChart,
} from "./DashboardCharts";
import {
  buildCumulativeCashflowSeries,
  buildOnlineSensitivityScenarios,
  buildOnlineUnitDonut,
  buildPriceHistogramBuckets,
} from "./chartMath";
import { DASHBOARD_CHART_COLORS, DASHBOARD_SERIES_COLORS } from "./dashboardPalette";

type OnlinePreviewSection =
  "skor" | "peringkat" | "bep" | "histogram" | "struktur" | "sensitivitas";

function translateOnlineScoreLabel(label: string | null | undefined, locale: "id" | "en"): string {
  if (!label) return tx(locale, "Tanpa Sampel", "No Samples");
  if (locale === "id") return label;
  const map: Record<string, string> = {
    Berpeluang: "Promising",
    "Peluang Menjanjikan": "Promising",
    Sedang: "Moderate",
    "Ketat / Berisiko": "Tight / Risky",
  };
  return map[label] ?? label;
}

const BAR_COLORS = DASHBOARD_CHART_COLORS;

const OnlinePriceComparisonChart = dynamic(
  () => import("./OnlinePriceComparisonChart").then((mod) => mod.OnlinePriceComparisonChart),
  {
    ssr: false,
    loading: () => (
      <div
        className="mt-4 h-[290px] w-full animate-pulse rounded-2xl bg-raised/70"
        aria-hidden="true"
      />
    ),
  },
);

const CompetitorForm = dynamic(
  () => import("@/components/online/CompetitorShop").then((mod) => mod.CompetitorForm),
  { ssr: false },
);

const CompetitorLinks = dynamic(
  () => import("@/components/online/CompetitorShop").then((mod) => mod.CompetitorLinks),
  { ssr: false },
);

function DeferredChart({
  minHeight,
  children,
}: {
  minHeight: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "64px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={ref} className="flex w-full min-w-0 flex-1 flex-col" style={{ minHeight }}>
      {visible ? (
        children
      ) : (
        <div
          className="w-full flex-1 animate-pulse rounded-2xl bg-raised/50"
          style={{ minHeight }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export function OnlineAnalyticsBoard({
  analysis,
  reportId,
  onUpdated,
}: {
  analysis: OnlineAnalysisResult;
  reportId?: string;
  onUpdated?: (next: OnlineAnalysisResult) => void;
}) {
  const { locale } = useLocale();
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>
          {tx(locale, "Menyiapkan grafik toko online...", "Preparing online store charts...")}
        </span>
      </div>
    );
  }

  return (
    <HydratedOnlineAnalyticsBoard analysis={analysis} reportId={reportId} onUpdated={onUpdated} />
  );
}

function HydratedOnlineAnalyticsBoard({
  analysis,
  reportId,
  onUpdated,
}: {
  analysis: OnlineAnalysisResult;
  reportId?: string;
  onUpdated?: (next: OnlineAnalysisResult) => void;
}) {
  const { locale } = useLocale();
  const storageId = reportId ?? analysis.id;
  const modalTabs: readonly ChartSectionTab[] = [
    { id: "skor", label: tx(locale, "Skor & Pillar Niche", "Score & Niche Pillars") },
    { id: "peringkat", label: tx(locale, "Perbandingan Harga", "Price Comparison") },
    { id: "bep", label: tx(locale, "Kurva & BEP Online", "Cashflow & Online BEP") },
    { id: "histogram", label: tx(locale, "Daftar & +Kompetitor", "List & +Competitor") },
    { id: "struktur", label: tx(locale, "Struktur Harga Jual", "Price Structure") },
    { id: "sensitivitas", label: tx(locale, "Sensitivitas Order", "Order Sensitivity") },
  ];
  const [initialExtras] = useState(() => getOnlineExtras(storageId));

  const [current, setCurrent] = useState(analysis);
  const [previewSection, setPreviewSection] = useState<OnlinePreviewSection | null>(null);

  const [manualCompetitors, setManualCompetitors] = useState<OnlineCompetitor[]>(() =>
    analysis.competitors.filter((c) => c.isManual),
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const [modalAwal, setModalAwal] = useState(() =>
    initialExtras.bepInput ? String(initialExtras.bepInput.modalAwal) : "5000000",
  );
  const [biayaTetap, setBiayaTetap] = useState(() =>
    initialExtras.bepInput ? String(initialExtras.bepInput.biayaTetapBulanan) : "1000000",
  );
  const [penjualanPerHari, setPenjualanPerHari] = useState(() =>
    initialExtras.bepInput ? String(initialExtras.bepInput.penjualanPerHari) : "",
  );
  const [hariBuka, setHariBuka] = useState(() =>
    initialExtras.bepInput ? String(initialExtras.bepInput.hariBukaPerBulan) : "30",
  );
  const [bepInputSaved, setBepInputSaved] = useState(initialExtras.bepInput ?? null);
  const [bepResult, setBepResult] = useState<OnlineBepResult | null>(
    () => initialExtras.bepResult ?? null,
  );

  const aiAdvice = initialExtras.advice?.advice ?? null;

  function persistExtras(extraPatch: Partial<OnlineStoredExtras>) {
    updateOnlineExtras(storageId, extraPatch);
    void patchOnlinePlan(storageId, {
      extras: { ...getOnlineExtras(storageId), ...extraPatch },
    }).catch(() => {});
  }

  const histogramBuckets = useMemo(
    () =>
      buildPriceHistogramBuckets(
        current.competitors,
        current.plannedPrice,
        current.priceStats.median,
        locale,
      ),
    [current.competitors, current.plannedPrice, current.priceStats.median, locale],
  );

  const hasMarketSample = current.hasMarketSample !== false && current.competitors.length > 0;
  const unitDonutSegments = useMemo(() => buildOnlineUnitDonut(current, locale), [current, locale]);

  const cashflowSeries = useMemo(() => {
    if (!bepInputSaved || !bepResult) return null;
    return buildCumulativeCashflowSeries({
      modalAwal: bepInputSaved.modalAwal,
      labaBersihBulanan: bepResult.labaBersihBulanan,
    });
  }, [bepInputSaved, bepResult]);

  const sensitivityScenarios = useMemo(() => {
    if (!bepInputSaved) return null;
    return buildOnlineSensitivityScenarios(current, bepInputSaved, locale);
  }, [current, bepInputSaved, locale]);

  const fullChartData = useMemo(() => {
    const compBars = current.competitors.slice(0, 7).map((c) => ({
      name: c.name.length > 22 ? `${c.name.slice(0, 22)}...` : c.name,
      price: c.price,
      isUser: false,
    }));
    return [
      {
        name: tx(locale, "Harga Rencana Anda", "Your Planned Price"),
        price: current.plannedPrice,
        isUser: true,
      },
      ...compBars,
    ];
  }, [current, locale]);

  async function refreshAnalysis(customManual: OnlineCompetitor[]) {
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      const updated = await refreshOnlineCompetitorsAnalysis({
        current: { ...current, id: storageId },
        storageId,
        nextManual: customManual,
        useLiveSerpApi: current.dataSource !== "benchmark",
      });
      setCurrent(updated);
      setManualCompetitors(updated.competitors.filter((c) => c.isManual));
      onUpdated?.(updated);
      return true;
    } catch (err) {
      setRefreshError(
        err instanceof Error
          ? err.message
          : tx(locale, "Gagal memperbarui analisis.", "Failed to refresh analysis."),
      );
      return false;
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleDeleteManualCompetitor(id: string) {
    void refreshAnalysis(manualCompetitors.filter((c) => c.id !== id));
  }

  function handleCalculateBep(e: FormEvent) {
    e.preventDefault();

    const modal = Number(modalAwal);
    const fixed = Number(biayaTetap || "0");
    const qtyDay = Number(penjualanPerHari);
    const days = Math.max(1, Math.min(31, Math.round(Number(hariBuka || "30"))));

    if (!Number.isFinite(modal) || modal <= 0 || !Number.isFinite(qtyDay) || qtyDay < 0) {
      return;
    }

    const feePerUnit = (current.plannedPrice * current.marketplaceFeePct) / 100;
    const adsPerUnit = (current.plannedPrice * current.adsPct) / 100;
    const potonganPerUnit = Math.round(feePerUnit + adsPerUnit + current.packingCostPerUnit);
    const labaBersihPerUnit = Math.round(
      current.plannedPrice - current.hppPerUnit - potonganPerUnit,
    );
    const unitPerBulan = qtyDay * days;
    const omzetBulanan = Math.round(current.plannedPrice * unitPerBulan);
    const biayaMarketplaceBulanan = Math.round((feePerUnit + adsPerUnit) * unitPerBulan);
    const labaBersihBulanan = Math.round(labaBersihPerUnit * unitPerBulan - fixed);

    const unitImpasPerBulan = labaBersihPerUnit > 0 ? Math.ceil(fixed / labaBersihPerUnit) : null;
    const bepBulan =
      labaBersihBulanan > 0 ? Math.ceil((modal / labaBersihBulanan) * 10) / 10 : null;
    const status: OnlineBepResult["status"] =
      labaBersihBulanan > 0 ? "untung" : labaBersihBulanan === 0 ? "impas" : "rugi";

    const nextResult: OnlineBepResult = {
      potonganPerUnit,
      labaBersihPerUnit,
      unitPerBulan,
      omzetBulanan,
      biayaMarketplaceBulanan,
      labaBersihBulanan,
      unitImpasPerBulan,
      bepBulan,
      status,
    };
    const nextInput = {
      modalAwal: modal,
      hargaJual: current.plannedPrice,
      hppPerUnit: current.hppPerUnit,
      packingCostPerUnit: current.packingCostPerUnit,
      marketplaceFeePct: current.marketplaceFeePct,
      adsPct: current.adsPct,
      biayaTetapBulanan: fixed,
      penjualanPerHari: qtyDay,
      hariBukaPerBulan: days,
    };

    setBepResult(nextResult);
    setBepInputSaved(nextInput);

    persistExtras({ bepInput: nextInput, bepResult: nextResult });
  }

  const maxBarPrice = Math.max(
    current.plannedPrice,
    ...current.competitors.slice(0, 5).map((c) => c.price),
    10_000,
  );
  const rankBarItems = [
    {
      id: "planned-user",
      label: tx(locale, "Harga Anda", "Your Price"),
      value: current.plannedPrice,
      maxValue: maxBarPrice,
      color: BAR_COLORS[0],
      highlight: true,
    },
    ...current.competitors.slice(0, 5).map((comp, idx) => ({
      id: comp.id,
      label: comp.shopName || comp.name,
      value: comp.price,
      maxValue: maxBarPrice,
      color: BAR_COLORS[(idx + 1) % BAR_COLORS.length],
      highlight: false,
    })),
  ];

  const unitCostPerPcs =
    current.hppPerUnit +
    current.packingCostPerUnit +
    current.marketplaceFeePerUnit +
    current.adsCostPerUnit;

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
        calloutNegative: s.labaBersih < 0,
        a: s.omzet,
        b: s.totalBiaya,
        c: Math.max(0, s.labaBersih),
      }))
    : hasMarketSample
      ? [
          {
            label: tx(locale, "Min Pasar", "Market Min"),
            a: current.priceStats.min,
            b: unitCostPerPcs,
            c: Math.max(0, current.priceStats.min - unitCostPerPcs),
          },
          {
            label: tx(locale, "Harga Anda", "Your Price"),
            highlight: true,
            callout: `${current.netMarginPct}%`,
            calloutNegative: current.netMarginPct < 0,
            a: current.plannedPrice,
            b: unitCostPerPcs,
            c: Math.max(0, current.netMarginPerUnit),
          },
          {
            label: "Median",
            a: current.priceStats.median,
            b: unitCostPerPcs,
            c: Math.max(0, current.priceStats.median - unitCostPerPcs),
          },
        ]
      : [
          {
            label: tx(locale, "Harga Anda", "Your Price"),
            highlight: true,
            callout: `${current.netMarginPct}%`,
            calloutNegative: current.netMarginPct < 0,
            a: current.plannedPrice,
            b: unitCostPerPcs,
            c: Math.max(0, current.netMarginPerUnit),
          },
        ];

  const safeMarginScore =
    typeof current.breakdown?.marginScore === "number" &&
    Number.isFinite(current.breakdown.marginScore)
      ? current.breakdown.marginScore
      : null;
  const safePriceScore =
    typeof current.breakdown?.priceScore === "number" &&
    Number.isFinite(current.breakdown.priceScore)
      ? current.breakdown.priceScore
      : null;
  const safeTrendScore =
    typeof current.breakdown?.trendScore === "number" &&
    Number.isFinite(current.breakdown.trendScore)
      ? current.breakdown.trendScore
      : null;
  const effectiveScore =
    hasMarketSample && typeof current.score === "number" && Number.isFinite(current.score)
      ? current.score
      : null;
  const scoreBadgeText = hasMarketSample
    ? translateOnlineScoreLabel(current.label, locale)
    : tx(locale, "Tanpa Sampel", "No Samples");

  const modalMetaMap: Record<OnlinePreviewSection, { title: string; subtitle: string }> = {
    skor: {
      title: `${tx(locale, "Skor Niche Online", "Online Niche Score")} - ${current.nicheLabel}`,
      subtitle: tx(
        locale,
        `${current.businessIdea} · Net margin ${formatRupiah(current.netMarginPerUnit, locale)}/unit (${current.netMarginPct}%)`,
        `${current.businessIdea} · Net margin ${formatRupiah(current.netMarginPerUnit, locale)}/unit (${current.netMarginPct}%)`,
      ),
    },
    peringkat: {
      title: tx(
        locale,
        "Perbandingan Harga Jual vs Produk Kompetitor",
        "Selling Price vs Competitor Products",
      ),
      subtitle: tx(
        locale,
        "Membandingkan harga rencana Anda terhadap produk aktif di marketplace",
        "Comparing your planned price against active marketplace listings",
      ),
    },
    bep: {
      title: tx(locale, "Kurva Arus Kas & Simulasi BEP Online", "Online Cashflow & BEP Simulation"),
      subtitle: tx(
        locale,
        `Potongan admin ${current.marketplaceFeePct}%, iklan ${current.adsPct}%, dan packing ${formatRupiah(current.packingCostPerUnit, locale)}`,
        `Admin fee ${current.marketplaceFeePct}%, ads ${current.adsPct}%, and packing ${formatRupiah(current.packingCostPerUnit, locale)}`,
      ),
    },
    histogram: {
      title: tx(
        locale,
        "Distribusi Harga Pasar & Daftar Kompetitor",
        "Market Price Distribution & Competitors",
      ),
      subtitle: hasMarketSample
        ? tx(
            locale,
            `Rentang pasar ${formatRupiah(current.priceStats.min, locale)} s/d ${formatRupiah(current.priceStats.max, locale)} (${current.competitors.length} produk)`,
            `Market range ${formatRupiah(current.priceStats.min, locale)} to ${formatRupiah(current.priceStats.max, locale)} (${current.competitors.length} products)`,
          )
        : tx(locale, "Belum ada sampel kompetitor", "No competitor samples yet"),
    },
    struktur: {
      title: `${tx(locale, "Struktur Harga Jual", "Selling Price Structure")} (${formatRupiah(current.plannedPrice, locale)})`,
      subtitle: tx(
        locale,
        "Rincian biaya per unit sebelum fixed cost bulanan",
        "Unit cost breakdown before monthly fixed costs",
      ),
    },
    sensitivitas: {
      title: tx(
        locale,
        "Sensitivitas Order & Proyeksi Omzet vs Biaya",
        "Order Sensitivity & Revenue vs Cost",
      ),
      subtitle: tx(
        locale,
        "Bandingkan skenario volume harian Anda di Shopee / Tokopedia",
        "Compare your daily order volume scenarios on Shopee / Tokopedia",
      ),
    },
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded-full border border-line/12 bg-surface px-3 py-1 font-medium text-body">
            {current.nicheLabel}
          </span>
          <span className="rounded-full border border-line/12 bg-surface px-3 py-1 capitalize">
            {current.platform === "keduanya" ? "Shopee & Tokopedia" : current.platform}
          </span>
          <span className="rounded-full border border-line/12 bg-surface px-3 py-1 tabular-nums">
            {tx(
              locale,
              `${current.competitors.length} produk`,
              `${current.competitors.length} products`,
            )}{" "}
            ·{" "}
            {current.dataSource === "serpapi"
              ? "Live SerpAPI"
              : current.dataSource === "hybrid"
                ? tx(locale, "Hybrid Live + Manual", "Hybrid Live + Manual")
                : tx(locale, "Acuan Benchmark", "Benchmark Reference")}
            {current.measuredConfidence
              ? ` · ${
                  current.measuredConfidence === "measured"
                    ? tx(locale, "Terukur", "Measured")
                    : current.measuredConfidence === "partial"
                      ? tx(locale, "Sebagian terukur", "Partially measured")
                      : current.measuredConfidence === "illustrative"
                        ? tx(locale, "Ilustratif", "Illustrative")
                        : tx(locale, "Tanpa sampel", "No samples")
                }`
              : ""}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SharePlanControl planType="online" sourceId={storageId} />

          <Link
            href={`/laporan/online/${storageId}`}
            prefetch={false}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium"
          >
            <span>{tx(locale, "Laporan Penuh", "Full Report")}</span>
            <ExternalLink className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          </Link>

          <OnlinePdfDownloadButton
            data={{
              analysis: current,
              bepInput: bepInputSaved,
              bepResult,
              aiAdvice,
            }}
          />
        </div>
      </div>

      {/* 7-Chart Asymmetric Grid Matching Saved Figcraft Online Frame */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* LEFT ZONE (4 Charts) */}
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-7">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* L1: Radial Gauge */}
            <div className="min-w-0 md:col-span-5">
              <ChartCardButton
                title={tx(locale, "Skor Niche Online", "Online Niche Score")}
                subtitle={`${current.businessIdea}`}
                badge={{
                  text: scoreBadgeText,
                  tone:
                    effectiveScore === null
                      ? "warning"
                      : effectiveScore >= 60
                        ? "success"
                        : effectiveScore >= 40
                          ? "warning"
                          : "danger",
                }}
                highlighted
                onOpen={() => setPreviewSection("skor")}
              >
                <DeferredChart minHeight={277}>
                  <RadialScoreGaugeChart
                    score={effectiveScore}
                    statusLabel={
                      hasMarketSample
                        ? scoreBadgeText
                        : tx(locale, "Belum cukup sampel", "Insufficient samples")
                    }
                    miniTitle={tx(locale, "Skor Pilar Utama", "Core Pillar Scores")}
                    miniBars={[
                      { label: "Margin", value: safeMarginScore, highlight: true },
                      {
                        label: tx(locale, "Harga", "Price"),
                        value: hasMarketSample ? safePriceScore : null,
                      },
                      { label: tx(locale, "Tren", "Trend"), value: safeTrendScore },
                    ]}
                  />
                </DeferredChart>
              </ChartCardButton>
            </div>

            {/* L2: Horizontal Bar Comparison vs Marketplace Competitors */}
            <div className="min-w-0 md:col-span-7">
              <ChartCardButton
                title={tx(locale, "Peringkat Harga vs Kompetitor", "Price Ranking vs Competitors")}
                subtitle={tx(
                  locale,
                  "Perbandingan harga Anda dengan sampel pasar",
                  "Your planned price compared against market samples",
                )}
                badge={{
                  text: tx(
                    locale,
                    `${current.competitors.length} produk`,
                    `${current.competitors.length} products`,
                  ),
                  tone: "accent",
                }}
                onOpen={() => setPreviewSection("peringkat")}
              >
                <DeferredChart minHeight={hasMarketSample ? 217 : 150}>
                  {hasMarketSample ? (
                    <HorizontalRankingChart
                      items={rankBarItems}
                      ticks={[0, Math.round(maxBarPrice * 0.5), maxBarPrice]}
                      formatValue={(val) =>
                        formatCompactIdr(val, locale, { unit: "k", maxFractionDigits: 0 })
                      }
                    />
                  ) : (
                    <div className="flex h-[150px] items-center justify-center rounded-2xl border border-dashed border-line/15 px-4 text-center text-xs text-muted">
                      {tx(
                        locale,
                        "Belum ada sampel kompetitor untuk dibandingkan.",
                        "No competitor samples yet to compare.",
                      )}
                    </div>
                  )}
                </DeferredChart>
              </ChartCardButton>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* L3: Cashflow & BEP Online Curve */}
            <div className="min-w-0 md:col-span-7">
              <ChartCardButton
                title={tx(locale, "Kurva Arus Kas & BEP Online", "Online Cashflow & BEP Curve")}
                subtitle={
                  bepInputSaved && bepResult
                    ? `${tx(locale, "Modal", "Capital")} ${formatRupiah(bepInputSaved.modalAwal, locale)} · ${tx(locale, "Laba", "Profit")} ${formatRupiah(bepResult.labaBersihBulanan, locale)}/${tx(locale, "bln", "mo")}`
                    : tx(
                        locale,
                        "Klik untuk hitung target order & BEP toko",
                        "Click to calculate order target & store BEP",
                      )
                }
                badge={
                  bepResult
                    ? {
                        text:
                          bepResult.bepBulan !== null
                            ? `BEP ${formatNumber(bepResult.bepBulan, 1, locale)} ${tx(locale, "bln", "mo")}`
                            : tx(locale, "Belum BEP", "Not yet BEP"),
                        tone: bepResult.bepBulan !== null ? "success" : "warning",
                      }
                    : { text: tx(locale, "Hitung BEP", "Calculate BEP"), tone: "neutral" }
                }
                onOpen={() => setPreviewSection("bep")}
              >
                <DeferredChart minHeight={223}>
                  <CumulativeBepAreaChart
                    series={cashflowSeries}
                    targetLegend={
                      bepInputSaved
                        ? `${tx(locale, "Target", "Target")} ${bepInputSaved.penjualanPerHari} ${tx(locale, "pcs/hr", "pcs/day")}`
                        : undefined
                    }
                    pessimisticLegend={
                      bepInputSaved
                        ? `${tx(locale, "Pesimis", "Pessimistic")} ${Math.round(bepInputSaved.penjualanPerHari * 0.6)} ${tx(locale, "pcs/hr", "pcs/day")}`
                        : undefined
                    }
                  />
                </DeferredChart>
              </ChartCardButton>
            </div>

            {/* L4: Market Price Histogram */}
            <div className="min-w-0 md:col-span-5">
              <ChartCardButton
                title={tx(locale, "Histogram Harga Kompetitor", "Competitor Price Histogram")}
                subtitle={
                  hasMarketSample
                    ? tx(
                        locale,
                        `Median pasar ${formatRupiah(current.priceStats.median, locale)}`,
                        `Market median ${formatRupiah(current.priceStats.median, locale)}`,
                      )
                    : tx(locale, "Belum ada sampel harga pasar", "No market price samples yet")
                }
                onOpen={() => setPreviewSection("histogram")}
              >
                <DeferredChart minHeight={hasMarketSample ? 246 : 150}>
                  {hasMarketSample ? (
                    <PriceHistogramChart
                      buckets={histogramBuckets}
                      totalSkus={current.competitors.length}
                      plannedLabel={`${tx(locale, "Anda", "You")} ${formatCompactIdr(current.plannedPrice, locale, { unit: "k", maxFractionDigits: 0 })}`}
                      medianLabel={`Med ${formatCompactIdr(current.priceStats.median, locale, { unit: "k", maxFractionDigits: 0 })}`}
                    />
                  ) : (
                    <div className="flex h-[150px] items-center justify-center rounded-2xl border border-dashed border-line/15 px-4 text-center text-xs text-muted">
                      {tx(
                        locale,
                        "Belum ada sampel kompetitor. Klik kartu ini untuk menambah produk pembanding.",
                        "No competitor samples yet. Click this card to add comparable products.",
                      )}
                    </div>
                  )}
                </DeferredChart>
              </ChartCardButton>
            </div>
          </div>
        </div>

        {/* RIGHT ZONE (Donut + Sensitivity) */}
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:col-span-5 xl:grid-cols-1">
          <div className="min-w-0">
            <ChartCardButton
              title={`${tx(locale, "Struktur Harga", "Price Structure")} (${formatCompactIdr(current.plannedPrice, locale, { unit: "k", maxFractionDigits: 0 })})`}
              subtitle={tx(
                locale,
                "Rasio HPP, admin, packing, iklan & net margin",
                "COGS, admin, packing, ads & net margin ratio",
              )}
              onOpen={() => setPreviewSection("struktur")}
            >
              <DeferredChart minHeight={203}>
                <DonutCompositionChart
                  segments={unitDonutSegments}
                  centerValue={`${current.netMarginPct}%`}
                  centerLabel="Net Margin"
                />
              </DeferredChart>
            </ChartCardButton>
          </div>

          <div className="min-w-0">
            <ChartCardButton
              title={
                sensitivityScenarios
                  ? tx(locale, "Sensitivitas Omzet vs Biaya", "Revenue vs Cost Sensitivity")
                  : hasMarketSample
                    ? tx(locale, "Ekonomi per Unit vs Pasar", "Unit Economics vs Market")
                    : tx(locale, "Ekonomi per Unit Anda", "Your Unit Economics")
              }
              subtitle={
                sensitivityScenarios
                  ? tx(
                      locale,
                      `Termasuk admin ${current.marketplaceFeePct}%, iklan ${current.adsPct}%`,
                      `Includes ${current.marketplaceFeePct}% admin, ${current.adsPct}% ads`,
                    )
                  : tx(
                      locale,
                      "Klik untuk proyeksi volume bulanan (BEP)",
                      "Click for monthly volume projection (BEP)",
                    )
              }
              onOpen={() => setPreviewSection("sensitivitas")}
            >
              <DeferredChart minHeight={235}>
                <SensitivityColumnsChart
                  groups={sensitivityDisplayGroups}
                  formatYTick={
                    sensitivityScenarios
                      ? (v) => formatCompactIdr(v, locale, { unit: "m", maxFractionDigits: 0 })
                      : (v) => formatCompactIdr(v, locale, { unit: "k", maxFractionDigits: 0 })
                  }
                  seriesConfig={[
                    {
                      key: "a",
                      label: sensitivityScenarios
                        ? tx(locale, "Omzet", "Revenue")
                        : tx(locale, "Harga Jual", "Selling Price"),
                      color: DASHBOARD_SERIES_COLORS.primary,
                    },
                    {
                      key: "b",
                      label: sensitivityScenarios
                        ? tx(locale, "Biaya", "Costs")
                        : tx(locale, "Total Biaya", "Total Cost"),
                      color: DASHBOARD_SERIES_COLORS.tertiary,
                    },
                    {
                      key: "c",
                      label: tx(locale, "Laba Bersih", "Net Profit"),
                      color: DASHBOARD_SERIES_COLORS.secondary,
                    },
                  ]}
                />
              </DeferredChart>
            </ChartCardButton>
          </div>
        </div>
      </div>

      {/* FULL INTERACTIVE PREVIEW MODAL */}
      {previewSection && (
        <ChartPreviewModal
          open
          title={modalMetaMap[previewSection].title}
          subtitle={modalMetaMap[previewSection].subtitle}
          tabs={modalTabs}
          activeTab={previewSection}
          onSelectTab={(tab) => setPreviewSection(tab as OnlinePreviewSection)}
          onClose={() => setPreviewSection(null)}
        >
        {(previewSection === "skor" || previewSection === "peringkat") && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  label: tx(locale, "Kesehatan Margin", "Margin Health"),
                  val: current.breakdown.marginScore,
                  weight: "35%",
                },
                {
                  label: tx(locale, "Daya Saing Harga", "Price Competitiveness"),
                  val: current.breakdown.priceScore,
                  weight: "25%",
                },
                {
                  label: tx(locale, "Ruang Persaingan", "Competition Room"),
                  val: current.breakdown.competitionScore,
                  weight: "20%",
                },
                {
                  label: tx(locale, "Indeks Tren Niche", "Niche Trend Index"),
                  val: current.breakdown.trendScore,
                  weight: "20%",
                },
              ].map((item) => (
                <div key={item.label} className="mercury-card rounded-2xl p-4">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span>{item.label}</span>
                    <span>
                      {tx(locale, "Bobot", "Weight")} {item.weight}
                    </span>
                  </div>
                  <p className="mt-1.5 text-2xl font-medium tabular-nums text-strong">
                    {item.val}/100
                  </p>
                </div>
              ))}
            </div>

            <div className="mercury-card rounded-3xl p-5 sm:p-6">
              <h3 className="text-base font-medium text-strong">
                {tx(
                  locale,
                  "Perbandingan Harga Anda vs Produk Kompetitor",
                  "Your Price vs Competitor Products",
                )}
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                {tx(
                  locale,
                  "Batang indigo menunjukkan harga jual rencana Anda dibandingkan produk pasar.",
                  "The indigo bar shows your planned selling price against market products.",
                )}
              </p>

              <OnlinePriceComparisonChart data={fullChartData} />
            </div>
          </div>
        )}

        {(previewSection === "bep" || previewSection === "sensitivitas") && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="mercury-card rounded-3xl p-5">
                <h3 className="text-base font-medium text-strong">
                  {tx(
                    locale,
                    "Kurva Arus Kas Online (12 Bulan)",
                    "Online Cashflow Curve (12 Months)",
                  )}
                </h3>
                <p className="mb-3 mt-0.5 text-xs text-muted">
                  {tx(
                    locale,
                    "Terhitung dari laba bersih unit setelah potongan marketplace dan iklan.",
                    "Calculated from unit net profit after marketplace fees and ads.",
                  )}
                </p>
                <CumulativeBepAreaChart series={cashflowSeries} />
              </div>

              <div className="mercury-card rounded-3xl p-5">
                <h3 className="text-base font-medium text-strong">
                  {tx(locale, "Sensitivitas Volume Penjualan", "Sales Volume Sensitivity")}
                </h3>
                <p className="mb-3 mt-0.5 text-xs text-muted">
                  {tx(
                    locale,
                    "Skor biaya dan laba bersih untuk skenario pesimis, target Anda, dan optimis.",
                    "Cost and net profit for pessimistic, target, and optimistic scenarios.",
                  )}
                </p>
                <SensitivityColumnsChart
                  groups={sensitivityDisplayGroups}
                  formatYTick={
                    sensitivityScenarios
                      ? (v) => formatCompactIdr(v, locale, { unit: "m", maxFractionDigits: 0 })
                      : (v) => formatCompactIdr(v, locale, { unit: "k", maxFractionDigits: 0 })
                  }
                  seriesConfig={[
                    {
                      key: "a",
                      label: sensitivityScenarios
                        ? tx(locale, "Omzet", "Revenue")
                        : tx(locale, "Harga Jual", "Selling Price"),
                      color: DASHBOARD_SERIES_COLORS.primary,
                    },
                    {
                      key: "b",
                      label: sensitivityScenarios
                        ? tx(locale, "Biaya", "Costs")
                        : tx(locale, "Total Biaya", "Total Cost"),
                      color: DASHBOARD_SERIES_COLORS.tertiary,
                    },
                    {
                      key: "c",
                      label: tx(locale, "Laba Bersih", "Net Profit"),
                      color: DASHBOARD_SERIES_COLORS.secondary,
                    },
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleCalculateBep}
                className="mercury-card rounded-3xl p-5 sm:p-6 lg:col-span-6"
              >
                <h3 className="text-lg font-medium text-strong">
                  {tx(
                    locale,
                    "Simulasi Balik Modal Toko Online",
                    "Online Store Payback Simulation",
                  )}
                </h3>
                <p className="mt-1 text-xs text-muted">
                  {tx(
                    locale,
                    `Otomatis memotong biaya admin marketplace (${current.marketplaceFeePct}%), iklan (${current.adsPct}%), dan packing (${formatRupiah(current.packingCostPerUnit, locale)}). Target penjualan harian wajib diisi sendiri.`,
                    `Automatically deducts marketplace admin fees (${current.marketplaceFeePct}%), ads (${current.adsPct}%), and packing (${formatRupiah(current.packingCostPerUnit, locale)}). You must enter the daily sales target yourself.`,
                  )}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-body">
                      {tx(
                        locale,
                        "Modal Awal (Stok, Foto, Branding) (Rp)",
                        "Initial Capital (Stock, Photos, Branding) (IDR)",
                      )}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={modalAwal}
                      onChange={(e) => setModalAwal(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-body">
                      {tx(
                        locale,
                        "Biaya Tetap Bulanan (Internet, Admin) (Rp)",
                        "Monthly Fixed Costs (Internet, Admin) (IDR)",
                      )}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={biayaTetap}
                      onChange={(e) => setBiayaTetap(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-body">
                      {tx(locale, "Target Penjualan per Hari (Unit)", "Daily Sales Target (Units)")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      placeholder={tx(locale, "Contoh: 15", "Example: 15")}
                      value={penjualanPerHari}
                      onChange={(e) => setPenjualanPerHari(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-body">
                      {tx(locale, "Hari Operasional / Bulan", "Operating Days / Month")}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={hariBuka}
                      onChange={(e) => setHariBuka(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="mercury-btn-primary mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium sm:w-auto"
                >
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  <span>{tx(locale, "Hitung BEP Online", "Calculate Online BEP")}</span>
                </button>
              </form>

              <div className="mercury-card rounded-3xl p-5 sm:p-6 lg:col-span-6">
                {!bepResult ? (
                  <div className="flex h-full flex-col items-center justify-center py-10 text-center text-xs text-muted">
                    <Calculator className="h-8 w-8 text-accent-soft" aria-hidden="true" />
                    <p className="mt-3 max-w-xs">
                      {tx(
                        locale,
                        "Isi target penjualan harian Anda untuk melihat proyeksi omzet, potongan biaya marketplace, laba bersih, dan estimasi balik modal.",
                        "Enter your daily sales target to see revenue projections, marketplace fee deductions, net profit, and estimated payback.",
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-base font-medium text-strong">
                        {tx(locale, "Hasil Proyeksi Online", "Online Projection Results")}
                      </h4>
                      <span
                        className={cn(
                          "rounded-full border px-3 py-0.5 text-xs font-medium uppercase",
                          bepResult.status === "untung"
                            ? "border-success/30 bg-success-strong/20 text-success"
                            : bepResult.status === "impas"
                              ? "border-warning/30 bg-warning-strong/20 text-warning"
                              : "border-danger/30 bg-danger-strong/20 text-danger",
                        )}
                      >
                        {bepResult.status === "untung"
                          ? tx(locale, "untung", "profitable")
                          : bepResult.status === "impas"
                            ? tx(locale, "impas", "break-even")
                            : tx(locale, "rugi", "loss")}
                      </span>
                    </div>

                    {bepResult.bepBulan === null && (
                      <div className="flex items-start gap-2 rounded-2xl border border-warning/30 bg-warning-strong/20 p-3 text-xs text-warning">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {tx(
                            locale,
                            "Belum balik modal dengan asumsi saat ini. Naikkan harga jual, tekan HPP / iklan, atau tingkatkan target penjualan harian.",
                            "Payback has not been reached with the current assumptions. Raise the selling price, reduce COGS / ads, or increase the daily sales target.",
                          )}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-raised p-3.5">
                        <p className="text-xs text-muted">
                          {tx(locale, "Estimasi Balik Modal", "Estimated Payback")}
                        </p>
                        <p className="mt-1 text-xl font-medium tabular-nums text-strong">
                          {bepResult.bepBulan !== null
                            ? `${formatNumber(bepResult.bepBulan, 1, locale)} ${tx(locale, "bulan", "months")}`
                            : "-"}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-raised p-3.5">
                        <p className="text-xs text-muted">
                          {tx(locale, "Laba Bersih / Bulan", "Net Profit / Month")}
                        </p>
                        <p
                          className={cn(
                            "mt-1 text-xl font-medium tabular-nums",
                            bepResult.labaBersihBulanan > 0 ? "text-success" : "text-danger",
                          )}
                        >
                          {formatRupiah(bepResult.labaBersihBulanan, locale)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-raised p-3.5">
                        <p className="text-xs text-muted">
                          {tx(locale, "Omzet Bulanan", "Monthly Revenue")}
                        </p>
                        <p className="mt-1 text-lg font-medium tabular-nums text-strong">
                          {formatRupiah(bepResult.omzetBulanan, locale)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-raised p-3.5">
                        <p className="text-xs text-muted">
                          {tx(locale, "Potongan Admin + Iklan / Bln", "Admin + Ad Fees / Mo")}
                        </p>
                        <p className="mt-1 text-lg font-medium tabular-nums text-warning">
                          {formatRupiah(bepResult.biayaMarketplaceBulanan, locale)}
                        </p>
                      </div>
                    </div>

                    <ScenarioAndPricingSummary
                      initialCapital={Number(modalAwal) || 0}
                      sellingPrice={current.plannedPrice}
                      unitVariableCost={current.hppPerUnit + current.packingCostPerUnit}
                      fixedMonthlyCost={Number(biayaTetap) || 0}
                      dailyUnits={Number(penjualanPerHari) || 0}
                      openDaysPerMonth={Number(hariBuka) || 30}
                      feeAndAdsPct={current.marketplaceFeePct + current.adsPct}
                      marketMedianPrice={hasMarketSample ? current.priceStats.median : null}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {previewSection === "histogram" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="mercury-card rounded-2xl p-4">
                <p className="text-xs text-muted">{tx(locale, "Harga Minimum", "Minimum Price")}</p>
                <p className="mt-1 text-lg font-medium tabular-nums text-strong">
                  {hasMarketSample ? formatRupiah(current.priceStats.min, locale) : "—"}
                </p>
              </div>
              <div className="mercury-card rounded-2xl p-4">
                <p className="text-xs text-muted">{tx(locale, "Harga Median", "Median Price")}</p>
                <p className="mt-1 text-lg font-medium tabular-nums text-success">
                  {hasMarketSample ? formatRupiah(current.priceStats.median, locale) : "—"}
                </p>
              </div>
              <div className="mercury-card rounded-2xl p-4">
                <p className="text-xs text-muted">
                  {tx(locale, "Harga Rencana Anda", "Your Planned Price")}
                </p>
                <p className="mt-1 text-lg font-medium tabular-nums text-accent-soft">
                  {formatRupiah(current.plannedPrice, locale)}
                </p>
              </div>
              <div className="mercury-card rounded-2xl p-4">
                <p className="text-xs text-muted">
                  {tx(locale, "Harga Maksimum", "Maximum Price")}
                </p>
                <p className="mt-1 text-lg font-medium tabular-nums text-strong">
                  {hasMarketSample ? formatRupiah(current.priceStats.max, locale) : "—"}
                </p>
              </div>
            </div>

            <div className="mercury-card rounded-3xl p-5 sm:p-6">
              <h3 className="text-base font-medium text-strong">
                {tx(
                  locale,
                  `Daftar Produk Kompetitor (${current.competitors.length})`,
                  `Competitor Products (${current.competitors.length})`,
                )}
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                {tx(
                  locale,
                  "Tambahkan sampel produk dari Shopee/Tokopedia agar histogram dan median harga terperbarui otomatis.",
                  "Add Shopee/Tokopedia product samples to update the price histogram and market median automatically.",
                )}
              </p>

              <CompetitorForm
                busy={isRefreshing}
                onAdd={(item) => refreshAnalysis([item, ...manualCompetitors])}
              />

              {refreshError && (
                <p className="mt-3 rounded-xl border border-danger/30 bg-danger-strong/20 p-3 text-xs text-danger">
                  {refreshError}
                </p>
              )}

              <ul className="mt-4 divide-y divide-line/10 rounded-2xl border border-line/10">
                {current.competitors.map((comp) => (
                  <li
                    key={comp.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-strong">{comp.name}</span>
                        <span className="rounded-full bg-line/10 px-2 py-0.5 text-[10px] text-accent-soft">
                          {comp.platform}
                        </span>
                        {comp.isManual && (
                          <span className="rounded-full bg-accent/25 px-2 py-0.5 text-[10px] text-accent-soft">
                            Manual
                          </span>
                        )}
                        {comp.provenance &&
                          ((comp.dataSource === "live" &&
                            comp.provenance.verificationStatus === "verified") ||
                            comp.provenance.sourceName.includes("Salinan klien")) && (
                            <span
                              title={`${comp.provenance.sourceName}${comp.provenance.verifiedAt ? ` · ${comp.provenance.verifiedAt}` : ""}`}
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px]",
                                comp.provenance.verificationStatus === "verified"
                                  ? "bg-success/15 text-success"
                                  : "bg-warning/15 text-warning",
                              )}
                            >
                              {comp.dataSource === "live" &&
                              comp.provenance.verificationStatus === "verified"
                                ? tx(locale, "Sumber Live", "Live Source")
                                : tx(locale, "Salinan klien", "Client-retained")}
                            </span>
                          )}
                      </div>
                      <p className="mt-0.5 text-muted">
                        <CompetitorLinks item={comp} />
                        {comp.monthlySold != null
                          ? ` · ${formatNumber(comp.monthlySold, 0, locale)} ${tx(locale, "terjual/bln", "sold/mo")}`
                          : ""}
                        {comp.reviewCount != null
                          ? ` · ${formatNumber(comp.reviewCount, 0, locale)} ${tx(locale, "ulasan", "reviews")}`
                          : ""}
                        {comp.rating != null ? ` · ★ ${comp.rating}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-medium tabular-nums text-strong">
                        {formatRupiah(comp.price, locale)}
                      </span>
                      {comp.isManual && (
                        <button
                          type="button"
                          disabled={isRefreshing}
                          onClick={() => handleDeleteManualCompetitor(comp.id)}
                          aria-label={tx(locale, `Hapus ${comp.name}`, `Delete ${comp.name}`)}
                          className="rounded-lg p-1 text-muted hover:bg-danger-strong/20 hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {previewSection === "struktur" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="mercury-card rounded-3xl p-5 lg:col-span-5">
              <h3 className="text-base font-medium text-strong">
                {tx(locale, "Komposisi Harga per Unit", "Price Composition per Unit")}
              </h3>
              <p className="mb-4 mt-0.5 text-xs text-muted">
                {tx(
                  locale,
                  `Proporsi biaya terhadap harga jual ${formatRupiah(current.plannedPrice, locale)}.`,
                  `Cost proportion against the selling price of ${formatRupiah(current.plannedPrice, locale)}.`,
                )}
              </p>
              <DonutCompositionChart
                segments={unitDonutSegments}
                centerValue={`${current.netMarginPct}%`}
                centerLabel={tx(locale, "Margin Bersih", "Net Margin")}
              />
            </div>

            <div className="mercury-card rounded-3xl p-5 lg:col-span-7">
              <h3 className="text-base font-medium text-strong">
                {tx(locale, "Rincian Unit Economics", "Unit Economics Breakdown")}
              </h3>
              <p className="mb-4 mt-0.5 text-xs text-muted">
                {tx(
                  locale,
                  "Dihitung langsung dari parameter biaya marketplace Anda.",
                  "Calculated directly from your marketplace cost parameters.",
                )}
              </p>
              <div className="space-y-2.5 text-sm">
                {[
                  {
                    label: tx(locale, "Harga Jual Rencana", "Planned Selling Price"),
                    val: current.plannedPrice,
                    tone: "text-strong",
                  },
                  {
                    label: tx(locale, "HPP / Modal Produk", "COGS / Product Cost"),
                    val: -current.hppPerUnit,
                    tone: "text-warning",
                  },
                  {
                    label: tx(
                      locale,
                      `Biaya Admin Marketplace (${current.marketplaceFeePct}%)`,
                      `Marketplace Admin Fee (${current.marketplaceFeePct}%)`,
                    ),
                    val: -current.marketplaceFeePerUnit,
                    tone: "text-warning",
                  },
                  {
                    label: tx(locale, "Biaya Packing per Pesanan", "Packing Cost per Order"),
                    val: -current.packingCostPerUnit,
                    tone: "text-muted",
                  },
                  {
                    label: tx(
                      locale,
                      `Anggaran Iklan (${current.adsPct}%)`,
                      `Ad Budget (${current.adsPct}%)`,
                    ),
                    val: -current.adsCostPerUnit,
                    tone: "text-muted",
                  },
                  {
                    label: tx(
                      locale,
                      `Laba Bersih per Unit (${current.netMarginPct}%)`,
                      `Net Profit per Unit (${current.netMarginPct}%)`,
                    ),
                    val: current.netMarginPerUnit,
                    tone:
                      current.netMarginPerUnit > 0
                        ? "text-success font-semibold"
                        : "text-danger font-semibold",
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-2xl border border-line/10 bg-raised px-4 py-3"
                  >
                    <span className="text-xs text-body">{row.label}</span>
                    <span
                      className={cn(
                        "font-mono text-sm tabular-nums",
                        row.val < 0 ? "text-danger" : row.tone,
                        row.tone.includes("font-semibold") && "font-semibold",
                      )}
                    >
                      {formatRupiah(row.val, locale)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        </ChartPreviewModal>
      )}
    </div>
  );
}
