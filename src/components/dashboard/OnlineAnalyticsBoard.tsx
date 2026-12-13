"use client";

import {
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lightbulb,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AiAdvice } from "@/lib/ai/advisor";
import { cn, formatNumber, formatRupiah } from "@/lib/client/format";
import { getOnlineExtras, saveOnlineHistory, updateOnlineExtras } from "@/lib/client/onlineStorage";
import { useHydrated } from "@/lib/client/useHydrated";
import type { OnlineAnalysisResult, OnlineBepResult, OnlineCompetitor } from "@/lib/online/types";
import { ChartPreviewModal, type ChartSectionTab } from "./ChartPreviewModal";
import {
  ChartCardButton,
  CumulativeBepAreaChart,
  DonutCompositionChart,
  HorizontalRankingChart,
  PriceHistogramChart,
  RadialScoreGaugeChart,
  ReadinessAiTallCard,
  SensitivityColumnsChart,
} from "./DashboardCharts";
import {
  buildCumulativeCashflowSeries,
  buildOnlineSensitivityScenarios,
  buildOnlineUnitDonut,
  buildPriceHistogramBuckets,
} from "./chartMath";

type OnlinePreviewSection =
  "skor" | "peringkat" | "bep" | "histogram" | "struktur" | "sensitivitas" | "advisor";

const ONLINE_MODAL_TABS: readonly ChartSectionTab[] = [
  { id: "skor", label: "Skor & Pillar Niche" },
  { id: "peringkat", label: "Perbandingan Harga" },
  { id: "bep", label: "Kurva & BEP Online" },
  { id: "histogram", label: "Daftar & +Kompetitor" },
  { id: "struktur", label: "Struktur Harga Jual" },
  { id: "sensitivitas", label: "Sensitivitas Order" },
  { id: "advisor", label: "AI Advisor & Izin" },
];

const BAR_COLORS = ["#5266EB", "#77C599", "#FC9B6F", "#77BECF", "#9CB4E8", "#FC92B4"] as const;

export function OnlineAnalyticsBoard({
  analysis,
  reportId,
  onUpdated,
}: {
  analysis: OnlineAnalysisResult;
  reportId?: string;
  onUpdated?: (next: OnlineAnalysisResult) => void;
}) {
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>Menyiapkan grafik toko online...</span>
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
  const storageId = reportId ?? analysis.id;
  const [initialExtras] = useState(() => getOnlineExtras(storageId));

  const [current, setCurrent] = useState(analysis);
  const [previewSection, setPreviewSection] = useState<OnlinePreviewSection | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [manualCompetitors, setManualCompetitors] = useState<OnlineCompetitor[]>(() =>
    analysis.competitors.filter((c) => c.isManual),
  );
  const [manualName, setManualName] = useState("");
  const [manualShop, setManualShop] = useState("");
  const [manualPrice, setManualPrice] = useState("");
  const [manualSold, setManualSold] = useState("");
  const [manualPlatform, setManualPlatform] = useState<"Shopee" | "Tokopedia">("Shopee");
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

  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<AiAdvice | null>(
    () => initialExtras.advice?.advice ?? null,
  );
  const [aiProvider, setAiProvider] = useState<"groq" | "gemini" | null>(
    () => initialExtras.advice?.provider ?? null,
  );
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const [checkedPermits, setCheckedPermits] = useState<Record<string, boolean>>(
    () => initialExtras.checkedPermits ?? {},
  );

  const histogramBuckets = useMemo(
    () =>
      buildPriceHistogramBuckets(
        current.competitors,
        current.plannedPrice,
        current.priceStats.median,
      ),
    [current.competitors, current.plannedPrice, current.priceStats.median],
  );

  const unitDonutSegments = useMemo(() => buildOnlineUnitDonut(current), [current]);

  const cashflowSeries = useMemo(() => {
    if (!bepInputSaved || !bepResult) return null;
    return buildCumulativeCashflowSeries({
      modalAwal: bepInputSaved.modalAwal,
      labaBersihBulanan: bepResult.labaBersihBulanan,
    });
  }, [bepInputSaved, bepResult]);

  const sensitivityScenarios = useMemo(() => {
    if (!bepInputSaved) return null;
    return buildOnlineSensitivityScenarios(current, bepInputSaved);
  }, [current, bepInputSaved]);

  const fullChartData = useMemo(() => {
    const compBars = current.competitors.slice(0, 7).map((c) => ({
      name: c.name.length > 22 ? `${c.name.slice(0, 22)}...` : c.name,
      price: c.price,
      isUser: false,
    }));
    return [{ name: "Harga Rencana Anda", price: current.plannedPrice, isUser: true }, ...compBars];
  }, [current]);

  async function refreshAnalysis(customManual: OnlineCompetitor[]) {
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      const res = await fetch("/api/online/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessIdea: current.businessIdea,
          nicheId: current.nicheId,
          platform: current.platform,
          plannedPrice: current.plannedPrice,
          hppPerUnit: current.hppPerUnit,
          packingCostPerUnit: current.packingCostPerUnit,
          adsPct: current.adsPct,
          useLiveSerpApi: current.dataSource === "serpapi",
          manualCompetitors: customManual,
        }),
      });
      const json = (await res.json()) as { analysis?: OnlineAnalysisResult; error?: string };
      if (!res.ok || !json.analysis) {
        throw new Error(json.error || "Gagal memperbarui analisis online.");
      }
      setCurrent(json.analysis);
      setManualCompetitors(json.analysis.competitors.filter((c) => c.isManual));
      saveOnlineHistory(json.analysis);
      onUpdated?.(json.analysis);
    } catch (err) {
      setRefreshError(err instanceof Error ? err.message : "Gagal memperbarui analisis.");
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleAddManualCompetitor(e: FormEvent) {
    e.preventDefault();
    const price = Number(manualPrice);
    if (!manualName.trim() || !Number.isFinite(price) || price <= 0) return;

    const newItem: OnlineCompetitor = {
      id: `manual-${Date.now()}`,
      name: manualName.trim(),
      shopName: manualShop.trim() || "Toko Kompetitor",
      platform: manualPlatform,
      price: Math.round(price),
      monthlySold: manualSold ? Number(manualSold) : null,
      rating: null,
      isManual: true,
    };

    setManualName("");
    setManualShop("");
    setManualPrice("");
    setManualSold("");
    void refreshAnalysis([newItem, ...manualCompetitors]);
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

    updateOnlineExtras(storageId, {
      bepInput: nextInput,
      bepResult: nextResult,
    });
  }

  async function handleAskOnlineAi() {
    setAiLoading(true);
    setAiNotice(null);
    try {
      const bepPayload =
        bepResult && penjualanPerHari !== ""
          ? {
              modalAwal: Number(modalAwal),
              hargaJual: current.plannedPrice,
              hppPerUnit: current.hppPerUnit,
              packingCostPerUnit: current.packingCostPerUnit,
              marketplaceFeePct: current.marketplaceFeePct,
              adsPct: current.adsPct,
              biayaTetapBulanan: Number(biayaTetap || "0"),
              penjualanPerHari: Number(penjualanPerHari),
              hariBukaPerBulan: Math.max(1, Math.min(31, Math.round(Number(hariBuka || "30")))),
            }
          : undefined;

      const res = await fetch("/api/online/advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis: current,
          ...(bepPayload ? { bepInput: bepPayload } : {}),
        }),
      });
      const json = (await res.json()) as {
        available?: boolean;
        provider?: "groq" | "gemini" | null;
        advice?: AiAdvice | null;
      };

      if (!json.available || !json.advice) {
        setAiNotice(
          "AI Advisor sedang tidak tersedia sementara. Seluruh skor, analisis harga, BEP, dan izin tetap dapat digunakan penuh.",
        );
        return;
      }

      setAiAdvice(json.advice);
      setAiProvider(json.provider ?? null);
      updateOnlineExtras(storageId, {
        advice: {
          advice: json.advice,
          provider: json.provider ?? null,
          updatedAt: new Date().toISOString(),
        },
      });
    } catch {
      setAiNotice("Gagal menghubungi AI Advisor. Coba lagi beberapa saat.");
    } finally {
      setAiLoading(false);
    }
  }

  function togglePermit(key: string, next: boolean) {
    const nextState = { ...checkedPermits, [key]: next };
    setCheckedPermits(nextState);
    updateOnlineExtras(storageId, { checkedPermits: nextState });
  }

  async function handleCopyShareLink() {
    const url = `${window.location.origin}/laporan/online/${storageId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      window.prompt("Salin tautan laporan online:", url);
    }
  }

  const maxBarPrice = Math.max(
    current.plannedPrice,
    ...current.competitors.slice(0, 5).map((c) => c.price),
    10_000,
  );
  const rankBarItems = [
    {
      id: "planned-user",
      label: "Harga Anda",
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

  const completedPermits = current.permits.filter(
    (item) => checkedPermits[`${current.nicheId}:${item.nama}`],
  ).length;
  const permitPct =
    current.permits.length > 0 ? Math.round((completedPermits / current.permits.length) * 100) : 0;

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
            ? `${s.labaBersih > 0 ? "+" : ""}${formatNumber(s.labaBersih / 1_000_000, 1)}jt`
            : undefined,
        a: s.omzet,
        b: s.totalBiaya,
        c: Math.max(0, s.labaBersih),
      }))
    : [
        {
          label: "Min Pasar",
          a: current.priceStats.min,
          b: unitCostPerPcs,
          c: Math.max(0, current.priceStats.min - unitCostPerPcs),
        },
        {
          label: "Harga Anda",
          highlight: true,
          callout: `${current.netMarginPct}%`,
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
      ];

  const modalMetaMap: Record<OnlinePreviewSection, { title: string; subtitle: string }> = {
    skor: {
      title: `Skor Niche Online - ${current.nicheLabel}`,
      subtitle: `${current.businessIdea} · Net margin ${formatRupiah(current.netMarginPerUnit)}/unit (${current.netMarginPct}%)`,
    },
    peringkat: {
      title: "Perbandingan Harga Jual vs Produk Kompetitor",
      subtitle: "Membandingkan harga rencana Anda terhadap produk aktif di marketplace",
    },
    bep: {
      title: "Kurva Arus Kas & Simulasi BEP Online",
      subtitle: `Potongan admin ${current.marketplaceFeePct}%, iklan ${current.adsPct}%, dan packing ${formatRupiah(current.packingCostPerUnit)}`,
    },
    histogram: {
      title: "Distribusi Harga Pasar & Daftar Kompetitor",
      subtitle: `Rentang pasar ${formatRupiah(current.priceStats.min)} s/d ${formatRupiah(current.priceStats.max)} (${current.competitors.length} SKU)`,
    },
    struktur: {
      title: `Struktur Harga Jual (${formatRupiah(current.plannedPrice)})`,
      subtitle: "Rincian biaya per unit sebelum fixed cost bulanan",
    },
    sensitivitas: {
      title: "Sensitivitas Order & Proyeksi Omzet vs Biaya",
      subtitle: "Bandingkan skenario volume harian Anda di Shopee / Tokopedia",
    },
    advisor: {
      title: "AI Advisor & Checklist Izin Toko Online",
      subtitle: `Strategi diferensiasi berbasis data dan izin kategori ${current.nicheLabel}`,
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
            {current.competitors.length} SKU ·{" "}
            {current.dataSource === "serpapi"
              ? "Live SerpAPI"
              : current.dataSource === "hybrid"
                ? "Hybrid Live + Manual"
                : "Benchmark"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            )}
            <span>{copiedLink ? "Tersalin" : "Bagikan Link"}</span>
          </button>

          <Link
            href={`/laporan/online/${storageId}`}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium"
          >
            <span>Laporan Penuh</span>
            <ExternalLink className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          </Link>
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
                title="Skor Niche Online"
                subtitle={`${current.businessIdea}`}
                badge={{
                  text: current.label,
                  tone:
                    current.score >= 60 ? "success" : current.score >= 40 ? "warning" : "danger",
                }}
                highlighted
                onOpen={() => setPreviewSection("skor")}
              >
                <RadialScoreGaugeChart
                  score={current.score}
                  statusLabel={current.label}
                  miniTitle="Skor Pilar Utama"
                  miniBars={[
                    { label: "Margin", value: current.breakdown.marginScore, highlight: true },
                    { label: "Harga", value: current.breakdown.priceScore },
                    { label: "Tren", value: current.breakdown.trendScore },
                  ]}
                />
              </ChartCardButton>
            </div>

            {/* L2: Horizontal Bar Comparison vs Marketplace Competitors */}
            <div className="min-w-0 md:col-span-7">
              <ChartCardButton
                title="Peringkat Harga vs Kompetitor"
                subtitle="Perbandingan harga Anda dengan sampel pasar"
                badge={{ text: `${current.competitors.length} SKU`, tone: "accent" }}
                onOpen={() => setPreviewSection("peringkat")}
              >
                <HorizontalRankingChart
                  items={rankBarItems}
                  ticks={[0, Math.round(maxBarPrice * 0.5), maxBarPrice]}
                  formatValue={(val) => `${Math.round(val / 1_000)}rb`}
                />
              </ChartCardButton>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* L3: Cashflow & BEP Online Curve */}
            <div className="min-w-0 md:col-span-7">
              <ChartCardButton
                title="Kurva Arus Kas & BEP Online"
                subtitle={
                  bepInputSaved && bepResult
                    ? `Modal ${formatRupiah(bepInputSaved.modalAwal)} · Laba ${formatRupiah(bepResult.labaBersihBulanan)}/bln`
                    : "Klik untuk hitung target order & BEP toko"
                }
                badge={
                  bepResult
                    ? {
                        text:
                          bepResult.bepBulan !== null
                            ? `BEP ${formatNumber(bepResult.bepBulan, 1)} bln`
                            : "Belum BEP",
                        tone: bepResult.bepBulan !== null ? "success" : "warning",
                      }
                    : { text: "Hitung BEP", tone: "neutral" }
                }
                onOpen={() => setPreviewSection("bep")}
              >
                <CumulativeBepAreaChart
                  series={cashflowSeries}
                  targetLegend={
                    bepInputSaved ? `Target ${bepInputSaved.penjualanPerHari} pcs/hr` : undefined
                  }
                  pessimisticLegend={
                    bepInputSaved
                      ? `Pesimis ${Math.round(bepInputSaved.penjualanPerHari * 0.6)} pcs/hr`
                      : undefined
                  }
                />
              </ChartCardButton>
            </div>

            {/* L4: Market Price Histogram */}
            <div className="min-w-0 md:col-span-5">
              <ChartCardButton
                title="Histogram Harga Kompetitor"
                subtitle={`Median pasar ${formatRupiah(current.priceStats.median)}`}
                onOpen={() => setPreviewSection("histogram")}
              >
                <PriceHistogramChart
                  buckets={histogramBuckets}
                  totalSkus={current.competitors.length}
                  plannedLabel={`Anda ${Math.round(current.plannedPrice / 1_000)}rb`}
                  medianLabel={`Med ${Math.round(current.priceStats.median / 1_000)}rb`}
                />
              </ChartCardButton>
            </div>
          </div>
        </div>

        {/* RIGHT ZONE (R-Top Donut + R-Bottom Sensitivity + R-Tall AI & Bullet Index) */}
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:col-span-5">
          <div className="min-w-0">
            <ChartCardButton
              title={`Struktur Harga (${Math.round(current.plannedPrice / 1_000)} rb)`}
              subtitle="Rasio HPP, admin, iklan & net margin"
              onOpen={() => setPreviewSection("struktur")}
            >
              <DonutCompositionChart
                segments={unitDonutSegments}
                centerValue={`${current.netMarginPct}%`}
                centerLabel="Net Margin"
              />
            </ChartCardButton>
          </div>

          <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
            <ChartCardButton
              title="Kesiapan Toko & Evaluasi AI"
              subtitle="Daya saing harga, margin & izin toko"
              className="h-full"
              onOpen={() => setPreviewSection("advisor")}
            >
              <ReadinessAiTallCard
                advice={aiAdvice}
                permitsSummary={`${completedPermits}/${current.permits.length} izin`}
                bullets={[
                  {
                    label: "Daya Saing Harga",
                    pct: current.breakdown.priceScore,
                    color: "#77C599",
                  },
                  {
                    label: "Kesehatan Margin",
                    pct: current.breakdown.marginScore,
                    color: "#5266EB",
                  },
                  {
                    label: "Izin Toko Online",
                    pct: permitPct,
                    color: "#77BECF",
                  },
                  {
                    label: "Ruang Persaingan",
                    pct: current.breakdown.competitionScore,
                    color: "#FC9B6F",
                  },
                ]}
              />
            </ChartCardButton>
          </div>

          <div className="min-w-0 md:col-start-1 md:row-start-2">
            <ChartCardButton
              title={
                sensitivityScenarios ? "Sensitivitas Omzet vs Biaya" : "Ekonomi per Unit vs Pasar"
              }
              subtitle={
                sensitivityScenarios
                  ? `Termasuk admin ${current.marketplaceFeePct}%, iklan ${current.adsPct}%`
                  : "Klik untuk proyeksi volume bulanan (BEP)"
              }
              onOpen={() => setPreviewSection("sensitivitas")}
            >
              <SensitivityColumnsChart
                groups={sensitivityDisplayGroups}
                formatYTick={
                  sensitivityScenarios
                    ? (v) => `${formatNumber(v / 1_000_000, 0)}jt`
                    : (v) => `${Math.round(v / 1_000)}rb`
                }
                seriesConfig={[
                  {
                    key: "a",
                    label: sensitivityScenarios ? "Omzet" : "Harga Jual",
                    color: "#5266EB",
                  },
                  {
                    key: "b",
                    label: sensitivityScenarios ? "Biaya" : "Total Biaya",
                    color: "#FC9B6F",
                  },
                  { key: "c", label: "Laba Bersih", color: "#77C599" },
                ]}
              />
            </ChartCardButton>
          </div>
        </div>
      </div>

      {/* FULL INTERACTIVE PREVIEW MODAL */}
      <ChartPreviewModal
        open={previewSection !== null}
        title={previewSection ? modalMetaMap[previewSection].title : ""}
        subtitle={previewSection ? modalMetaMap[previewSection].subtitle : ""}
        tabs={ONLINE_MODAL_TABS}
        activeTab={previewSection ?? "skor"}
        onSelectTab={(tab) => setPreviewSection(tab as OnlinePreviewSection)}
        onClose={() => setPreviewSection(null)}
      >
        {(previewSection === "skor" || previewSection === "peringkat") && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Kesehatan Margin", val: current.breakdown.marginScore, weight: "35%" },
                { label: "Daya Saing Harga", val: current.breakdown.priceScore, weight: "25%" },
                {
                  label: "Ruang Persaingan",
                  val: current.breakdown.competitionScore,
                  weight: "20%",
                },
                { label: "Indeks Tren Niche", val: current.breakdown.trendScore, weight: "20%" },
              ].map((item) => (
                <div key={item.label} className="mercury-card rounded-2xl p-4">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span>{item.label}</span>
                    <span>Bobot {item.weight}</span>
                  </div>
                  <p className="mt-1.5 text-2xl font-medium tabular-nums text-strong">
                    {item.val}/100
                  </p>
                </div>
              ))}
            </div>

            <div className="mercury-card rounded-3xl p-5 sm:p-6">
              <h3 className="text-base font-medium text-strong">
                Perbandingan Harga Anda vs Produk Kompetitor
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Batang indigo menunjukkan harga jual rencana Anda dibandingkan produk pasar.
              </p>

              <div className="mt-4 h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={fullChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="color-mix(in oklab, var(--line) 12%, transparent)"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                      tickFormatter={(v) => `${Math.round(Number(v) / 1000)}rb`}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fill: "var(--body)", fontSize: 11 }}
                    />
                    <Tooltip
                      cursor={{ fill: "color-mix(in oklab, var(--line) 6%, transparent)" }}
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        color: "var(--strong)",
                        borderRadius: 12,
                        border: "1px solid color-mix(in oklab, var(--line) 14%, transparent)",
                        fontSize: 12,
                      }}
                      formatter={(value) => [formatRupiah(Number(value)), "Harga"]}
                    />
                    <Bar dataKey="price" radius={[0, 6, 6, 0]} barSize={18}>
                      {fullChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.isUser ? "var(--accent)" : "var(--info)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {(previewSection === "bep" || previewSection === "sensitivitas") && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="mercury-card rounded-3xl p-5">
                <h3 className="text-base font-medium text-strong">
                  Kurva Arus Kas Online (12 Bulan)
                </h3>
                <p className="mb-3 mt-0.5 text-xs text-muted">
                  Terhitung dari laba bersih unit setelah potongan marketplace dan iklan.
                </p>
                <CumulativeBepAreaChart series={cashflowSeries} />
              </div>

              <div className="mercury-card rounded-3xl p-5">
                <h3 className="text-base font-medium text-strong">Sensitivitas Volume Penjualan</h3>
                <p className="mb-3 mt-0.5 text-xs text-muted">
                  Skor biaya dan laba bersih untuk skenario pesimis, target Anda, dan optimis.
                </p>
                <SensitivityColumnsChart
                  groups={sensitivityDisplayGroups}
                  formatYTick={
                    sensitivityScenarios
                      ? (v) => `${formatNumber(v / 1_000_000, 0)}jt`
                      : (v) => `${Math.round(v / 1_000)}rb`
                  }
                  seriesConfig={[
                    {
                      key: "a",
                      label: sensitivityScenarios ? "Omzet" : "Harga Jual",
                      color: "#5266EB",
                    },
                    {
                      key: "b",
                      label: sensitivityScenarios ? "Biaya" : "Total Biaya",
                      color: "#FC9B6F",
                    },
                    { key: "c", label: "Laba Bersih", color: "#77C599" },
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
                  Simulasi Balik Modal Toko Online
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Otomatis memotong biaya admin marketplace ({current.marketplaceFeePct}%), iklan (
                  {current.adsPct}%), dan packing ({formatRupiah(current.packingCostPerUnit)}).
                  Target penjualan harian wajib diisi sendiri.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-body">
                      Modal Awal (Stok, Foto, Branding) (Rp)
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
                      Biaya Tetap Bulanan (Internet, Admin) (Rp)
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
                      Target Penjualan per Hari (Unit)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      placeholder="Contoh: 15"
                      value={penjualanPerHari}
                      onChange={(e) => setPenjualanPerHari(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-body">
                      Hari Operasional / Bulan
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
                  <span>Hitung BEP Online</span>
                </button>
              </form>

              <div className="mercury-card rounded-3xl p-5 sm:p-6 lg:col-span-6">
                {!bepResult ? (
                  <div className="flex h-full flex-col items-center justify-center py-10 text-center text-xs text-muted">
                    <Calculator className="h-8 w-8 text-accent-soft" aria-hidden="true" />
                    <p className="mt-3 max-w-xs">
                      Isi target penjualan harian Anda untuk melihat proyeksi omzet, potongan biaya
                      marketplace, laba bersih, dan estimasi balik modal.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-base font-medium text-strong">Hasil Proyeksi Online</h4>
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
                        {bepResult.status}
                      </span>
                    </div>

                    {bepResult.bepBulan === null && (
                      <div className="flex items-start gap-2 rounded-2xl border border-warning/30 bg-warning-strong/20 p-3 text-xs text-warning">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Belum balik modal dengan asumsi saat ini. Naikkan harga jual, tekan HPP /
                          iklan, atau tingkatkan target penjualan harian.
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-raised p-3.5">
                        <p className="text-xs text-muted">Estimasi Balik Modal</p>
                        <p className="mt-1 text-xl font-medium tabular-nums text-strong">
                          {bepResult.bepBulan !== null ? `${bepResult.bepBulan} bulan` : "-"}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-raised p-3.5">
                        <p className="text-xs text-muted">Laba Bersih / Bulan</p>
                        <p
                          className={cn(
                            "mt-1 text-xl font-medium tabular-nums",
                            bepResult.labaBersihBulanan > 0 ? "text-success" : "text-danger",
                          )}
                        >
                          {formatRupiah(bepResult.labaBersihBulanan)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-raised p-3.5">
                        <p className="text-xs text-muted">Omzet Bulanan</p>
                        <p className="mt-1 text-lg font-medium tabular-nums text-strong">
                          {formatRupiah(bepResult.omzetBulanan)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-raised p-3.5">
                        <p className="text-xs text-muted">Potongan Admin + Iklan / Bln</p>
                        <p className="mt-1 text-lg font-medium tabular-nums text-warning">
                          {formatRupiah(bepResult.biayaMarketplaceBulanan)}
                        </p>
                      </div>
                    </div>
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
                <p className="text-xs text-muted">Harga Minimum</p>
                <p className="mt-1 text-lg font-medium tabular-nums text-strong">
                  {formatRupiah(current.priceStats.min)}
                </p>
              </div>
              <div className="mercury-card rounded-2xl p-4">
                <p className="text-xs text-muted">Harga Median</p>
                <p className="mt-1 text-lg font-medium tabular-nums text-success">
                  {formatRupiah(current.priceStats.median)}
                </p>
              </div>
              <div className="mercury-card rounded-2xl p-4">
                <p className="text-xs text-muted">Harga Rencana Anda</p>
                <p className="mt-1 text-lg font-medium tabular-nums text-accent-soft">
                  {formatRupiah(current.plannedPrice)}
                </p>
              </div>
              <div className="mercury-card rounded-2xl p-4">
                <p className="text-xs text-muted">Harga Maksimum</p>
                <p className="mt-1 text-lg font-medium tabular-nums text-strong">
                  {formatRupiah(current.priceStats.max)}
                </p>
              </div>
            </div>

            <div className="mercury-card rounded-3xl p-5 sm:p-6">
              <h3 className="text-base font-medium text-strong">
                Daftar Produk Kompetitor ({current.competitors.length})
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Tambahkan sampel produk dari Shopee/Tokopedia agar histogram dan median harga
                terperbarui otomatis.
              </p>

              <form
                onSubmit={handleAddManualCompetitor}
                className="mt-4 grid grid-cols-1 gap-2.5 rounded-2xl border border-line/10 bg-raised/80 p-3.5 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Nama produk kompetitor"
                  className="h-9 rounded-xl border border-line/12 bg-surface px-3 text-xs text-strong placeholder:text-muted/55 sm:col-span-4"
                />
                <input
                  type="text"
                  value={manualShop}
                  onChange={(e) => setManualShop(e.target.value)}
                  placeholder="Nama toko"
                  className="h-9 rounded-xl border border-line/12 bg-surface px-3 text-xs text-strong placeholder:text-muted/55 sm:col-span-2"
                />
                <input
                  type="number"
                  value={manualPrice}
                  onChange={(e) => setManualPrice(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="h-9 rounded-xl border border-line/12 bg-surface px-3 text-xs tabular-nums text-strong placeholder:text-muted/55 sm:col-span-2"
                />
                <input
                  type="number"
                  value={manualSold}
                  onChange={(e) => setManualSold(e.target.value)}
                  placeholder="Terjual/bln"
                  className="h-9 rounded-xl border border-line/12 bg-surface px-3 text-xs tabular-nums text-strong placeholder:text-muted/55 sm:col-span-1"
                />
                <select
                  value={manualPlatform}
                  onChange={(e) => setManualPlatform(e.target.value as "Shopee" | "Tokopedia")}
                  className="h-9 rounded-xl border border-line/12 bg-surface px-2 text-xs text-strong sm:col-span-1"
                >
                  <option value="Shopee">Shopee</option>
                  <option value="Tokopedia">Tokopedia</option>
                </select>
                <button
                  type="submit"
                  disabled={isRefreshing}
                  className="mercury-btn-primary inline-flex h-9 items-center justify-center gap-1 rounded-xl px-3 text-xs font-medium disabled:opacity-60 sm:col-span-2"
                >
                  {isRefreshing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Tambah</span>
                </button>
              </form>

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
                      </div>
                      <p className="mt-0.5 text-muted">
                        {comp.shopName}
                        {comp.monthlySold != null
                          ? ` · ${formatNumber(comp.monthlySold, 0)} terjual/ulasan`
                          : ""}
                        {comp.rating != null ? ` · ★ ${comp.rating}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-medium tabular-nums text-strong">
                        {formatRupiah(comp.price)}
                      </span>
                      {comp.link && (
                        <a
                          href={comp.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent-soft hover:text-strong"
                          aria-label={`Buka ${comp.name}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      {comp.isManual && (
                        <button
                          type="button"
                          onClick={() => handleDeleteManualCompetitor(comp.id)}
                          aria-label={`Hapus ${comp.name}`}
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
              <h3 className="text-base font-medium text-strong">Komposisi Harga per Unit</h3>
              <p className="mb-4 mt-0.5 text-xs text-muted">
                Proporsi biaya terhadap harga jual {formatRupiah(current.plannedPrice)}.
              </p>
              <DonutCompositionChart
                segments={unitDonutSegments}
                centerValue={`${current.netMarginPct}%`}
                centerLabel="Net Margin"
              />
            </div>

            <div className="mercury-card rounded-3xl p-5 lg:col-span-7">
              <h3 className="text-base font-medium text-strong">Rincian Unit Economics</h3>
              <p className="mb-4 mt-0.5 text-xs text-muted">
                Dihitung langsung dari parameter biaya marketplace Anda.
              </p>
              <div className="space-y-2.5 text-sm">
                {[
                  { label: "Harga Jual Rencana", val: current.plannedPrice, tone: "text-strong" },
                  { label: "HPP / Modal Produk", val: -current.hppPerUnit, tone: "text-warning" },
                  {
                    label: `Biaya Admin Marketplace (${current.marketplaceFeePct}%)`,
                    val: -current.marketplaceFeePerUnit,
                    tone: "text-warning",
                  },
                  {
                    label: "Biaya Packing per Pesanan",
                    val: -current.packingCostPerUnit,
                    tone: "text-muted",
                  },
                  {
                    label: `Anggaran Iklan (${current.adsPct}%)`,
                    val: -current.adsCostPerUnit,
                    tone: "text-muted",
                  },
                  {
                    label: `Laba Bersih per Unit (${current.netMarginPct}%)`,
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
                    <span className={cn("font-mono text-sm tabular-nums", row.tone)}>
                      {formatRupiah(row.val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {previewSection === "advisor" && (
          <div className="space-y-6">
            <div className="mercury-inverted-card rounded-3xl p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft/15 px-3 py-1 text-xs font-medium text-accent-soft">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>AI Business Advisor · Mode Online</span>
                  </span>
                  <h3 className="mt-2.5 text-xl font-medium text-strong">
                    Konsultasikan strategi toko online Anda berbasis data
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                    AI membaca skor peluang online ({current.score}/100), margin bersih setelah
                    potongan admin ({formatRupiah(current.netMarginPerUnit)}/unit), median harga
                    pasar ({formatRupiah(current.priceStats.median)})
                    {bepResult ? ", serta hasil simulasi BEP Online Anda" : ""}.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAskOnlineAi}
                  disabled={aiLoading}
                  className="mercury-btn-primary inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium disabled:opacity-65"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Menyusun Strategi...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>{aiAdvice ? "Perbarui Saran AI" : "Konsultasi AI Advisor"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {aiNotice && (
              <div className="flex items-start gap-2 rounded-2xl border border-warning/30 bg-warning-strong/20 p-4 text-xs text-warning">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{aiNotice}</span>
              </div>
            )}

            {aiAdvice && (
              <div className="mercury-card rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h4 className="text-base font-medium text-strong">
                    Strategi Bisnis: {current.businessIdea}
                  </h4>
                  {aiProvider && (
                    <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-[11px] font-medium uppercase text-accent-soft">
                      {aiProvider}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-success/30 bg-success-strong/18 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-success">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Kelebihan</span>
                    </div>
                    <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-body">
                      {aiAdvice.kelebihan.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-warning/30 bg-warning-strong/18 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-warning">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <span>Risiko</span>
                    </div>
                    <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-body">
                      {aiAdvice.risiko.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-accent-soft/30 bg-accent/18 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-accent-soft">
                      <Lightbulb className="h-4 w-4" aria-hidden="true" />
                      <span>Strategi Diferensiasi</span>
                    </div>
                    <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-body">
                      {aiAdvice.strategi.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div className="mercury-card rounded-3xl p-5 sm:p-6">
              <h3 className="text-lg font-medium text-strong">
                Checklist Izin &amp; Persiapan Toko Online ({current.nicheLabel})
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Diverifikasi pada {current.diverifikasiPada}. Centang poin yang sudah Anda siapkan.
              </p>

              <div className="mt-4 space-y-3">
                {current.permits.map((item) => {
                  const key = `${current.nicheId}:${item.nama}`;
                  const checked = Boolean(checkedPermits[key]);
                  return (
                    <div
                      key={key}
                      className={cn(
                        "rounded-2xl border p-4 transition-colors",
                        checked
                          ? "border-success/35 bg-success-strong/15"
                          : "border-line/10 bg-raised",
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          id={key}
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => togglePermit(key, e.target.checked)}
                          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-accent"
                        />
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <label
                              htmlFor={key}
                              className={cn(
                                "cursor-pointer text-sm font-medium",
                                checked ? "text-muted line-through" : "text-strong",
                              )}
                            >
                              {item.nama}
                            </label>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-medium",
                                item.wajib
                                  ? "bg-danger-strong/20 text-danger"
                                  : "bg-line/10 text-muted",
                              )}
                            >
                              {item.wajib ? "Wajib" : "Opsional"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted">{item.keterangan}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-muted">
                            <span>Instansi: {item.instansi}</span>
                            <a
                              href={item.sumber}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-accent-soft hover:text-strong"
                            >
                              <span>Sumber resmi</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </ChartPreviewModal>
    </div>
  );
}
