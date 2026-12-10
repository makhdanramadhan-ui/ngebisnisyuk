"use client";

import {
  AlertTriangle,
  BarChart3,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Database,
  ExternalLink,
  Lightbulb,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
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

type OnlineTab = "pasar" | "bep" | "advisor" | "izin";

export type OnlineReportViewProps = {
  analysis: OnlineAnalysisResult;
  mode?: "workspace" | "readonly";
  reportId?: string;
  onUpdated?: (next: OnlineAnalysisResult) => void;
};

function getOnlineScoreTone(score: number) {
  if (score >= 60) {
    return {
      text: "text-success",
      bg: "bg-success-strong/20",
      border: "border-success/30",
    };
  }
  if (score >= 40) {
    return {
      text: "text-warning",
      bg: "bg-warning-strong/20",
      border: "border-warning/30",
    };
  }
  return {
    text: "text-danger",
    bg: "bg-danger-strong/20",
    border: "border-danger/30",
  };
}

export function OnlineReportView(props: OnlineReportViewProps) {
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div className="mercury-card flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-3xl p-8 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
        <span>Menyiapkan laporan...</span>
      </div>
    );
  }

  return <HydratedOnlineReportView {...props} />;
}

function HydratedOnlineReportView({
  analysis,
  mode = "workspace",
  reportId,
  onUpdated,
}: OnlineReportViewProps) {
  const isReadonly = mode === "readonly";
  const storageId = reportId ?? analysis.id;

  const [initialExtras] = useState(() => getOnlineExtras(storageId));

  const [current, setCurrent] = useState(analysis);
  const [activeTab, setActiveTab] = useState<OnlineTab>("pasar");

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

  const priceChartData = useMemo(() => {
    const compBars = current.competitors.slice(0, 7).map((c) => ({
      name: c.name.length > 22 ? `${c.name.slice(0, 22)}…` : c.name,
      price: c.price,
      isUser: false,
    }));
    return [{ name: "Harga Rencana Anda", price: current.plannedPrice, isUser: true }, ...compBars];
  }, [current]);

  const scoreTone = getOnlineScoreTone(current.score);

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
    setBepResult(nextResult);

    updateOnlineExtras(storageId, {
      bepInput: {
        modalAwal: modal,
        hargaJual: current.plannedPrice,
        hppPerUnit: current.hppPerUnit,
        packingCostPerUnit: current.packingCostPerUnit,
        marketplaceFeePct: current.marketplaceFeePct,
        adsPct: current.adsPct,
        biayaTetapBulanan: fixed,
        penjualanPerHari: qtyDay,
        hariBukaPerBulan: days,
      },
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
          "AI Advisor sedang tidak tersedia sementara. Seluruh skor peluang online, analisis harga, BEP, dan izin tetap dapat digunakan penuh.",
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

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="mercury-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">Skor Peluang Online</span>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                scoreTone.bg,
                scoreTone.text,
                scoreTone.border,
              )}
            >
              {current.label}
            </span>
          </div>
          <p className="mt-2 text-3xl font-medium tabular-nums text-strong">{current.score}/100</p>
          <p className="mt-1 truncate text-xs text-muted">{current.businessIdea}</p>
        </div>

        <div className="mercury-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">Margin Bersih / Unit</span>
            <span className="rounded-full bg-line/10 px-2 py-0.5 text-[11px] tabular-nums text-accent-soft">
              {current.netMarginPct}%
            </span>
          </div>
          <p
            className={cn(
              "mt-2 text-2xl font-medium tabular-nums sm:text-3xl",
              current.netMarginPerUnit > 0 ? "text-success" : "text-danger",
            )}
          >
            {formatRupiah(current.netMarginPerUnit)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            Admin {current.marketplaceFeePct}% ({formatRupiah(current.marketplaceFeePerUnit)}) +
            Iklan {current.adsPct}%
          </p>
        </div>

        <div className="mercury-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">Posisi Harga vs Pasar</span>
            <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] capitalize text-accent-soft">
              {current.priceStats.position.replace("-", " ")}
            </span>
          </div>
          <p className="mt-2 text-2xl font-medium tabular-nums text-strong">
            {formatRupiah(current.priceStats.median)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            Median pasar ({formatRupiah(current.priceStats.min)} –{" "}
            {formatRupiah(current.priceStats.max)})
          </p>
        </div>

        <div className="mercury-inverted-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <Database className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
              <span>
                {current.dataSource === "benchmark"
                  ? "Benchmark Tren"
                  : current.dataSource === "serpapi"
                    ? "Live SerpAPI"
                    : "Hybrid (Live + Manual)"}
              </span>
            </span>
            <Sparkles className="h-4 w-4 text-accent-soft" aria-hidden="true" />
          </div>
          <p className="mt-2 text-sm font-medium text-strong">
            {aiAdvice ? "Strategi AI sudah siap" : "Konsultasikan hasil ini ke AI"}
          </p>
          <button
            type="button"
            onClick={() => setActiveTab("advisor")}
            className="mt-3 inline-flex h-8 w-fit items-center rounded-full bg-accent px-3.5 text-xs font-medium text-white hover:bg-accent-hover"
          >
            Tanya AI Advisor
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { key: "pasar", label: "Pasar & Kompetitor", icon: BarChart3 },
            { key: "bep", label: "Simulasi BEP Online", icon: Calculator },
            { key: "advisor", label: "AI Business Advisor", icon: Sparkles },
            { key: "izin", label: "Checklist Izin Online", icon: ClipboardCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-2 rounded-4xl border px-4 text-xs font-medium transition-colors sm:text-sm",
                active
                  ? "border-accent bg-accent text-white"
                  : "border-line/12 bg-raised text-body hover:bg-raised-hover",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Market */}
      {activeTab === "pasar" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Kesehatan Margin", val: current.breakdown.marginScore, weight: "35%" },
              { label: "Daya Saing Harga", val: current.breakdown.priceScore, weight: "25%" },
              { label: "Ruang Persaingan", val: current.breakdown.competitionScore, weight: "20%" },
              { label: "Indeks Tren Niche", val: current.breakdown.trendScore, weight: "20%" },
            ].map((item) => (
              <div key={item.label} className="mercury-card rounded-2xl p-3.5">
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span>{item.label}</span>
                  <span>Bobot {item.weight}</span>
                </div>
                <p className="mt-1.5 text-xl font-medium tabular-nums text-strong">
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

            <div className="mt-4 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={priceChartData}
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
                    {priceChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.isUser ? "var(--accent)" : "var(--info)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mercury-card rounded-3xl p-5 sm:p-6">
            <h3 className="text-base font-medium text-strong">
              Daftar Produk Kompetitor ({current.competitors.length})
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {isReadonly
                ? "Data kompetitor dari analisis yang dibagikan. Buka di dashboard untuk menambah sampel manual."
                : "Tambahkan sampel produk dari Shopee/Tokopedia yang Anda amati agar skor dan median harga makin akurat."}
            </p>

            {!isReadonly && (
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
            )}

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
                        className="text-accent-soft hover:text-white"
                        aria-label={`Buka ${comp.name}`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    {comp.isManual && !isReadonly && (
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

      {/* TAB 2: BEP */}
      {activeTab === "bep" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCalculateBep}
            className="mercury-card rounded-3xl p-5 sm:p-6 lg:col-span-6"
          >
            <h3 className="text-lg font-medium text-strong">Simulasi Balik Modal Toko Online</h3>
            <p className="mt-1 text-xs text-muted">
              Otomatis memotong biaya admin marketplace ({current.marketplaceFeePct}%), iklan (
              {current.adsPct}%), dan packing ({formatRupiah(current.packingCostPerUnit)}). Target
              penjualan harian wajib diisi sendiri.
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
                      {bepResult.bepBulan !== null ? `${bepResult.bepBulan} bulan` : "—"}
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
      )}

      {/* TAB 3: AI */}
      {activeTab === "advisor" && (
        <div className="space-y-4">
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
                  potongan admin ({formatRupiah(current.netMarginPerUnit)}/unit), median harga pasar
                  ({formatRupiah(current.priceStats.median)})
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
                  Strategi Bisnis — {current.businessIdea}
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
        </div>
      )}

      {/* TAB 4: Permits */}
      {activeTab === "izin" && (
        <div className="mercury-card rounded-3xl p-5 sm:p-6">
          <h3 className="text-lg font-medium text-strong">
            Checklist Izin &amp; Persiapan Toko Online — {current.nicheLabel}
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
                    checked ? "border-success/35 bg-success-strong/15" : "border-line/10 bg-raised",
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
                          className="inline-flex items-center gap-1 font-medium text-accent-soft hover:text-white"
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
      )}
    </div>
  );
}
