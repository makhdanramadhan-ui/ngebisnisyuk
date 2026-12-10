"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Database,
  ExternalLink,
  Lightbulb,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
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
import { PillTabs, type PillTab } from "@/components/ui/PillTabs";
import type { AiAdvice } from "@/lib/ai/advisor";
import { cn, formatNumber, formatRupiah } from "@/lib/client/format";
import type {
  OnlineAnalysisResult,
  OnlineBepResult,
  OnlineCompetitor,
  OnlinePlatform,
} from "@/lib/online/types";

type NicheOption = {
  id: string;
  label: string;
  contohProduk: string;
  trendScore: number;
  feePct: { shopee: number; tokopedia: number };
};

type BenchmarksResponse = {
  diverifikasiPada: string;
  sumberTarif: string;
  serpApiEnabled: boolean;
  niches: NicheOption[];
};

type OnlineTab = "pasar" | "bep" | "advisor" | "izin";

const ONLINE_TABS: ReadonlyArray<PillTab<OnlineTab>> = [
  { key: "pasar", label: "Pasar & Kompetitor", icon: BarChart3 },
  { key: "bep", label: "Simulasi BEP Online", icon: Calculator },
  { key: "advisor", label: "AI Business Advisor", icon: Sparkles },
  { key: "izin", label: "Checklist Izin Online", icon: ClipboardCheck },
];

const ONLINE_HISTORY_KEY = "ngebisnisyuk:online-history:v1";
const ONLINE_PERMITS_KEY = "ngebisnisyuk:online-permits:v1";
const EMPTY_ONLINE_HISTORY: OnlineAnalysisResult[] = [];
const EMPTY_ONLINE_PERMITS: Record<string, boolean> = {};

const onlineStoreListeners = new Set<() => void>();
let cachedOnlineHistoryRaw: string | null | undefined = undefined;
let cachedOnlineHistoryVal: OnlineAnalysisResult[] = EMPTY_ONLINE_HISTORY;
let cachedOnlinePermitsRaw: string | null | undefined = undefined;
let cachedOnlinePermitsVal: Record<string, boolean> = EMPTY_ONLINE_PERMITS;

function emitOnlineStoreChange(): void {
  for (const listener of onlineStoreListeners) {
    listener();
  }
}

function subscribeOnlineStore(listener: () => void): () => void {
  onlineStoreListeners.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", listener);
  }
  return () => {
    onlineStoreListeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", listener);
    }
  };
}

function getServerOnlineHistory(): OnlineAnalysisResult[] {
  return EMPTY_ONLINE_HISTORY;
}

function getServerOnlinePermits(): Record<string, boolean> {
  return EMPTY_ONLINE_PERMITS;
}

function loadOnlineHistory(): OnlineAnalysisResult[] {
  if (typeof window === "undefined") return EMPTY_ONLINE_HISTORY;
  try {
    const raw = window.localStorage.getItem(ONLINE_HISTORY_KEY);
    if (raw === cachedOnlineHistoryRaw) return cachedOnlineHistoryVal;
    cachedOnlineHistoryRaw = raw;
    if (!raw) {
      cachedOnlineHistoryVal = EMPTY_ONLINE_HISTORY;
      return cachedOnlineHistoryVal;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedOnlineHistoryVal = Array.isArray(parsed)
      ? (parsed as OnlineAnalysisResult[])
      : EMPTY_ONLINE_HISTORY;
    return cachedOnlineHistoryVal;
  } catch {
    return EMPTY_ONLINE_HISTORY;
  }
}

function saveOnlineHistory(item: OnlineAnalysisResult): void {
  const next = [item, ...loadOnlineHistory().filter((x) => x.id !== item.id)].slice(0, 10);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ONLINE_HISTORY_KEY, JSON.stringify(next));
      emitOnlineStoreChange();
    } catch {
      // Ignore storage errors
    }
  }
}

function deleteOnlineHistory(id: string): void {
  const next = loadOnlineHistory().filter((x) => x.id !== id);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ONLINE_HISTORY_KEY, JSON.stringify(next));
      emitOnlineStoreChange();
    } catch {
      // Ignore storage errors
    }
  }
}

function loadOnlinePermits(): Record<string, boolean> {
  if (typeof window === "undefined") return EMPTY_ONLINE_PERMITS;
  try {
    const raw = window.localStorage.getItem(ONLINE_PERMITS_KEY);
    if (raw === cachedOnlinePermitsRaw) return cachedOnlinePermitsVal;
    cachedOnlinePermitsRaw = raw;
    if (!raw) {
      cachedOnlinePermitsVal = EMPTY_ONLINE_PERMITS;
      return cachedOnlinePermitsVal;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedOnlinePermitsVal =
      typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, boolean>)
        : EMPTY_ONLINE_PERMITS;
    return cachedOnlinePermitsVal;
  } catch {
    return EMPTY_ONLINE_PERMITS;
  }
}

function saveOnlinePermits(map: Record<string, boolean>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ONLINE_PERMITS_KEY, JSON.stringify(map));
    emitOnlineStoreChange();
  } catch {
    // Ignore storage errors
  }
}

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

export function OnlineWorkspace() {
  const { data: benchmarksData } = useQuery<BenchmarksResponse>({
    queryKey: ["online", "benchmarks"],
    queryFn: async () => {
      const res = await fetch("/api/online/benchmarks");
      if (!res.ok) throw new Error("Gagal memuat benchmark online");
      return (await res.json()) as BenchmarksResponse;
    },
    staleTime: 5 * 60_000,
  });

  const niches = useMemo(() => benchmarksData?.niches ?? [], [benchmarksData]);

  // Step 2 Form State
  const [nicheSearch, setNicheSearch] = useState("");
  const [selectedNicheId, setSelectedNicheId] = useState("fashion-muslim");
  const [businessIdea, setBusinessIdea] = useState("");
  const [platform, setPlatform] = useState<OnlinePlatform>("keduanya");
  const [plannedPrice, setPlannedPrice] = useState("45000");
  const [hppPerUnit, setHppPerUnit] = useState("20000");
  const [packingCost, setPackingCost] = useState("2500");
  const [adsPct, setAdsPct] = useState("5");
  const [useLiveSerpApi, setUseLiveSerpApi] = useState(false);

  const [manualCompetitors, setManualCompetitors] = useState<OnlineCompetitor[]>([]);
  const [manualName, setManualName] = useState("");
  const [manualShop, setManualShop] = useState("");
  const [manualPrice, setManualPrice] = useState("");
  const [manualSold, setManualSold] = useState("");
  const [manualPlatform, setManualPlatform] = useState<"Shopee" | "Tokopedia">("Shopee");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<OnlineAnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<OnlineTab>("pasar");
  const [tabDir, setTabDir] = useState<"next" | "prev">("next");

  function handleTabChange(nextTab: OnlineTab) {
    if (nextTab === activeTab) return;
    const prevIdx = ONLINE_TABS.findIndex((t) => t.key === activeTab);
    const nextIdx = ONLINE_TABS.findIndex((t) => t.key === nextTab);
    setTabDir(nextIdx >= prevIdx ? "next" : "prev");
    setActiveTab(nextTab);
  }
  const history = useSyncExternalStore(
    subscribeOnlineStore,
    loadOnlineHistory,
    getServerOnlineHistory,
  );

  // Online BEP State
  const [modalAwal, setModalAwal] = useState("5000000");
  const [biayaTetap, setBiayaTetap] = useState("1000000");
  const [penjualanPerHari, setPenjualanPerHari] = useState("");
  const [hariBuka, setHariBuka] = useState("30");
  const [bepResult, setBepResult] = useState<OnlineBepResult | null>(null);
  const [bepError, setBepError] = useState<string | null>(null);

  // AI Advisor State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<AiAdvice | null>(null);
  const [aiProvider, setAiProvider] = useState<"groq" | "gemini" | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Permit Checklist State
  const checkedPermits = useSyncExternalStore(
    subscribeOnlineStore,
    loadOnlinePermits,
    getServerOnlinePermits,
  );

  const filteredNiches = useMemo(() => {
    const q = nicheSearch.trim().toLowerCase();
    if (!q) return niches;
    return niches.filter(
      (n) => n.label.toLowerCase().includes(q) || n.contohProduk.toLowerCase().includes(q),
    );
  }, [niches, nicheSearch]);

  const selectedNicheMeta = useMemo(
    () => niches.find((n) => n.id === selectedNicheId) ?? null,
    [niches, selectedNicheId],
  );

  async function runAnalysis(customManual?: OnlineCompetitor[]) {
    const idea = businessIdea.trim() || selectedNicheMeta?.label || "Usaha Online UMKM";
    const priceNum = Number(plannedPrice);
    const hppNum = Number(hppPerUnit);
    const packingNum = Number(packingCost || "0");
    const adsNum = Number(adsPct || "0");

    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setAnalyzeError("Masukkan harga jual rencana yang valid (> Rp 0).");
      return;
    }
    if (!Number.isFinite(hppNum) || hppNum < 0) {
      setAnalyzeError("Masukkan HPP / modal produk per unit yang valid (≥ Rp 0).");
      return;
    }

    setAnalyzeError(null);
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/online/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessIdea: idea,
          nicheId: selectedNicheId,
          platform,
          plannedPrice: priceNum,
          hppPerUnit: hppNum,
          packingCostPerUnit: packingNum,
          adsPct: adsNum,
          useLiveSerpApi,
          manualCompetitors: customManual ?? manualCompetitors,
        }),
      });
      const json = (await res.json()) as { analysis?: OnlineAnalysisResult; error?: string };
      if (!res.ok || !json.analysis) {
        throw new Error(json.error || "Gagal menganalisis peluang usaha online.");
      }

      setAnalysis(json.analysis);
      setAiAdvice(null);
      setAiNotice(null);
      setBepResult(null);
      saveOnlineHistory(json.analysis);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Terjadi kesalahan saat analisis.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void runAnalysis();
  }

  function handleAddManualCompetitor(e: FormEvent) {
    e.preventDefault();
    const p = Number(manualPrice);
    if (!manualName.trim() || !Number.isFinite(p) || p <= 0) return;

    const newItem: OnlineCompetitor = {
      id: `manual-${Date.now()}`,
      name: manualName.trim(),
      shopName: manualShop.trim() || "Toko Kompetitor",
      platform: manualPlatform,
      price: Math.round(p),
      monthlySold: manualSold ? Number(manualSold) : null,
      rating: null,
      isManual: true,
    };

    const nextList = [newItem, ...manualCompetitors];
    setManualCompetitors(nextList);
    setManualName("");
    setManualShop("");
    setManualPrice("");
    setManualSold("");
    if (analysis) {
      void runAnalysis(nextList);
    }
  }

  function handleDeleteManualCompetitor(id: string) {
    const nextList = manualCompetitors.filter((c) => c.id !== id);
    setManualCompetitors(nextList);
    if (analysis) {
      void runAnalysis(nextList);
    }
  }

  function handleCalculateBep(e: FormEvent) {
    e.preventDefault();
    if (!analysis) return;

    const modal = Number(modalAwal);
    const fixed = Number(biayaTetap || "0");
    const qtyDay = Number(penjualanPerHari);
    const days = Math.max(1, Math.min(31, Math.round(Number(hariBuka || "30"))));

    if (!Number.isFinite(modal) || modal <= 0) {
      setBepError("Masukkan modal awal lebih dari Rp 0.");
      return;
    }
    if (!Number.isFinite(qtyDay) || qtyDay < 0 || penjualanPerHari.trim() === "") {
      setBepError("Masukkan target penjualan per hari yang valid (≥ 0).");
      return;
    }
    setBepError(null);

    const feePerUnit = (analysis.plannedPrice * analysis.marketplaceFeePct) / 100;
    const adsPerUnit = (analysis.plannedPrice * analysis.adsPct) / 100;
    const potonganPerUnit = Math.round(feePerUnit + adsPerUnit + analysis.packingCostPerUnit);
    const labaBersihPerUnit = Math.round(
      analysis.plannedPrice - analysis.hppPerUnit - potonganPerUnit,
    );
    const unitPerBulan = qtyDay * days;
    const omzetBulanan = Math.round(analysis.plannedPrice * unitPerBulan);
    const biayaMarketplaceBulanan = Math.round((feePerUnit + adsPerUnit) * unitPerBulan);
    const labaBersihBulanan = Math.round(labaBersihPerUnit * unitPerBulan - fixed);

    const unitImpasPerBulan = labaBersihPerUnit > 0 ? Math.ceil(fixed / labaBersihPerUnit) : null;
    const bepBulan =
      labaBersihBulanan > 0 ? Math.ceil((modal / labaBersihBulanan) * 10) / 10 : null;
    const status: OnlineBepResult["status"] =
      labaBersihBulanan > 0 ? "untung" : labaBersihBulanan === 0 ? "impas" : "rugi";

    setBepResult({
      potonganPerUnit,
      labaBersihPerUnit,
      unitPerBulan,
      omzetBulanan,
      biayaMarketplaceBulanan,
      labaBersihBulanan,
      unitImpasPerBulan,
      bepBulan,
      status,
    });
  }

  async function handleAskOnlineAi() {
    if (!analysis) return;
    setAiLoading(true);
    setAiNotice(null);
    try {
      const bepPayload =
        bepResult && penjualanPerHari !== ""
          ? {
              modalAwal: Number(modalAwal),
              hargaJual: analysis.plannedPrice,
              hppPerUnit: analysis.hppPerUnit,
              packingCostPerUnit: analysis.packingCostPerUnit,
              marketplaceFeePct: analysis.marketplaceFeePct,
              adsPct: analysis.adsPct,
              biayaTetapBulanan: Number(biayaTetap || "0"),
              penjualanPerHari: Number(penjualanPerHari),
              hariBukaPerBulan: Math.max(1, Math.min(31, Math.round(Number(hariBuka || "30")))),
            }
          : undefined;

      const res = await fetch("/api/online/advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis,
          ...(bepPayload ? { bepInput: bepPayload } : {}),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        available?: boolean;
        provider?: "groq" | "gemini" | null;
        advice?: AiAdvice | null;
        error?: string;
      };

      if (res.status === 429) {
        setAiNotice(
          "Batas permintaan AI tercapai (maks. 10 permintaan/jam per IP). Coba lagi nanti — seluruh data skor, harga, BEP, dan izin tetap tersedia.",
        );
        return;
      }

      if (!res.ok || !json.available || !json.advice) {
        setAiNotice(
          json.error ||
            "AI Advisor sedang tidak tersedia sementara. Seluruh skor peluang online, analisis harga, BEP, dan izin tetap dapat digunakan penuh.",
        );
        return;
      }

      setAiAdvice(json.advice);
      setAiProvider(json.provider ?? null);
    } catch {
      setAiNotice("Gagal menghubungi AI Advisor. Coba lagi beberapa saat.");
    } finally {
      setAiLoading(false);
    }
  }

  const priceChartData = useMemo(() => {
    if (!analysis) return [];
    const compBars = analysis.competitors.slice(0, 7).map((c) => ({
      name: c.name.length > 22 ? `${c.name.slice(0, 22)}…` : c.name,
      price: c.price,
      isUser: false,
    }));
    return [
      {
        name: "Harga Rencana Anda",
        price: analysis.plannedPrice,
        isUser: true,
      },
      ...compBars,
    ];
  }, [analysis]);

  const scoreTone = analysis ? getOnlineScoreTone(analysis.score) : null;

  return (
    <div className="space-y-6">
      {/* Step 2: Online Product & Niche Input Card */}
      <form onSubmit={handleFormSubmit} className="mercury-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
              Langkah 2 · Usaha Online (Marketplace)
            </span>
            <h2 className="mt-1 text-xl font-medium text-strong sm:text-2xl">
              Produk atau usaha online apa yang ingin Anda bangun?
            </h2>
          </div>
          <span className="text-xs text-muted">
            {niches.length} niche tren acuan + fallback SerpAPI
          </span>
        </div>

        {/* Niche Searchable Selector */}
        <div className="mt-5 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label className="text-xs font-medium text-body">
              Pilih Niche Acuan Tren (atau pilih &ldquo;Lainnya / Custom&rdquo;)
            </label>
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="text"
                value={nicheSearch}
                onChange={(e) => setNicheSearch(e.target.value)}
                placeholder="Cari dari 20 niche tren..."
                aria-label="Cari niche online"
                className="h-9 w-full rounded-full border border-line/12 bg-raised pl-8 pr-3 text-xs text-strong placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-accent-soft"
              />
            </div>
          </div>

          <div className="grid max-h-[210px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">
            {filteredNiches.map((niche) => {
              const active = selectedNicheId === niche.id;
              return (
                <button
                  key={niche.id}
                  type="button"
                  onClick={() => setSelectedNicheId(niche.id)}
                  className={cn(
                    "flex flex-col items-start rounded-2xl border p-3 text-left transition-colors",
                    active
                      ? "border-accent bg-accent/20 text-strong"
                      : "border-line/10 bg-raised text-body hover:border-accent-soft/40",
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="line-clamp-1 text-xs font-medium text-strong">
                      {niche.label}
                    </span>
                    <span className="shrink-0 rounded-full bg-line/10 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-accent-soft">
                      Tren {niche.trendScore}
                    </span>
                  </div>
                  <span className="mt-1 line-clamp-1 text-[11px] text-muted">
                    {niche.contohProduk}
                  </span>
                </button>
              );
            })}

            {/* Custom / Lainnya option triggering SerpAPI live lookup */}
            <button
              type="button"
              onClick={() => setSelectedNicheId("lainnya")}
              className={cn(
                "flex flex-col items-start rounded-2xl border p-3 text-left transition-colors",
                selectedNicheId === "lainnya"
                  ? "border-accent bg-accent/20 text-strong"
                  : "border-dashed border-line/20 bg-raised/70 text-body hover:border-accent-soft/50",
              )}
            >
              <span className="text-xs font-medium text-accent-soft">
                + Lainnya / Produk Custom
              </span>
              <span className="mt-1 line-clamp-1 text-[11px] text-muted">
                Otomatis cari harga live via SerpAPI
              </span>
            </button>
          </div>
        </div>

        {/* Business Idea + Platform + Pricing Inputs */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <label htmlFor="online-idea" className="block text-xs font-medium text-body">
              Jenis Usaha / Nama Produk yang Ingin Dibangun
            </label>
            <input
              id="online-idea"
              type="text"
              value={businessIdea}
              onChange={(e) => setBusinessIdea(e.target.value)}
              placeholder={
                selectedNicheMeta
                  ? `Contoh: ${selectedNicheMeta.contohProduk.split(",")[0]}`
                  : "Contoh: Kandang Kucing Kayu Minimalis"
              }
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3.5 text-sm text-strong placeholder:text-muted/55 focus-visible:outline-2 focus-visible:outline-accent-soft"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-body">Target Marketplace</label>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {(["shopee", "tokopedia", "keduanya"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={cn(
                    "h-11 rounded-xl border text-xs font-medium capitalize transition-colors",
                    platform === p
                      ? "border-accent bg-accent text-white"
                      : "border-line/12 bg-raised text-muted hover:text-strong",
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="online-price" className="block text-xs font-medium text-body">
              Harga Jual (Rp)
            </label>
            <input
              id="online-price"
              type="number"
              min={100}
              value={plannedPrice}
              onChange={(e) => setPlannedPrice(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong focus-visible:outline-2 focus-visible:outline-accent-soft"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="online-hpp" className="block text-xs font-medium text-body">
              HPP / Modal Unit (Rp)
            </label>
            <input
              id="online-hpp"
              type="number"
              min={0}
              value={hppPerUnit}
              onChange={(e) => setHppPerUnit(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong focus-visible:outline-2 focus-visible:outline-accent-soft"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="online-packing" className="block text-xs font-medium text-body">
              Biaya Packing / Unit (Rp)
            </label>
            <input
              id="online-packing"
              type="number"
              min={0}
              value={packingCost}
              onChange={(e) => setPackingCost(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong focus-visible:outline-2 focus-visible:outline-accent-soft"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="online-ads" className="block text-xs font-medium text-body">
              Estimasi Iklan Marketplace (%)
            </label>
            <input
              id="online-ads"
              type="number"
              min={0}
              max={60}
              step="0.5"
              value={adsPct}
              onChange={(e) => setAdsPct(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-strong focus-visible:outline-2 focus-visible:outline-accent-soft"
            />
          </div>

          <div className="flex items-end lg:col-span-6">
            <label className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-line/12 bg-raised/80 px-3.5 text-xs text-body">
              <input
                type="checkbox"
                checked={useLiveSerpApi || selectedNicheId === "lainnya"}
                disabled={selectedNicheId === "lainnya"}
                onChange={(e) => setUseLiveSerpApi(e.target.checked)}
                className="h-4 w-4 rounded accent-accent"
              />
              <span>
                {selectedNicheId === "lainnya"
                  ? "Mode Custom: otomatis cek harga live SerpAPI jika API key aktif"
                  : "Perkaya dengan cek harga live SerpAPI (opsional — hemat kuota jika dimatikan)"}
              </span>
            </label>
          </div>
        </div>

        {analyzeError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-strong/20 p-3 text-xs text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{analyzeError}</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Acuan biaya admin marketplace:{" "}
            <strong className="text-strong tabular-nums">
              Shopee {selectedNicheMeta?.feePct.shopee ?? 7.5}% · Tokopedia{" "}
              {selectedNicheMeta?.feePct.tokopedia ?? 6.5}%
            </strong>
          </p>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="mercury-btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium sm:w-auto disabled:opacity-65"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menganalisis Pasar Online...</span>
              </>
            ) : (
              <>
                <span>Analisis Peluang Online</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Online Analysis Dashboard Results */}
      {analysis && scoreTone && (
        <div className="space-y-5">
          {/* Summary Strip */}
          <div className="animate-stagger grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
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
                  {analysis.label}
                </span>
              </div>
              <p className="mt-2 text-3xl font-medium tabular-nums text-strong">
                {analysis.score}/100
              </p>
              <p className="mt-1 truncate text-xs text-muted">{analysis.businessIdea}</p>
            </div>

            <div className="mercury-card rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">Margin Bersih / Unit</span>
                <span className="rounded-full bg-line/10 px-2 py-0.5 text-[11px] tabular-nums text-accent-soft">
                  {analysis.netMarginPct}%
                </span>
              </div>
              <p
                className={cn(
                  "mt-2 text-2xl font-medium tabular-nums sm:text-3xl",
                  analysis.netMarginPerUnit > 0 ? "text-success" : "text-danger",
                )}
              >
                {formatRupiah(analysis.netMarginPerUnit)}
              </p>
              <p className="mt-1 text-xs text-muted tabular-nums">
                Admin {analysis.marketplaceFeePct}% ({formatRupiah(analysis.marketplaceFeePerUnit)})
                + Iklan {analysis.adsPct}%
              </p>
            </div>

            <div className="mercury-card rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">Posisi Harga vs Pasar</span>
                <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] capitalize text-accent-soft">
                  {analysis.priceStats.position.replace("-", " ")}
                </span>
              </div>
              <p className="mt-2 text-2xl font-medium tabular-nums text-strong">
                {formatRupiah(analysis.priceStats.median)}
              </p>
              <p className="mt-1 text-xs text-muted tabular-nums">
                Median pasar ({formatRupiah(analysis.priceStats.min)} –{" "}
                {formatRupiah(analysis.priceStats.max)})
              </p>
            </div>

            <div className="mercury-inverted-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <Database className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                  <span>
                    {analysis.dataSource === "benchmark"
                      ? "Benchmark Tren"
                      : analysis.dataSource === "serpapi"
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
                onClick={() => handleTabChange("advisor")}
                className="mt-3 inline-flex h-8 w-fit items-center rounded-full bg-accent px-3.5 text-xs font-medium text-white hover:bg-accent-hover"
              >
                Tanya AI Advisor
              </button>
            </div>
          </div>

          <PillTabs
            tabs={ONLINE_TABS}
            active={activeTab}
            onChange={handleTabChange}
            label="Bagian analisis usaha online"
          />

          <div
            key={activeTab}
            role="tabpanel"
            className={tabDir === "next" ? "animate-tab-next" : "animate-tab-prev"}
          >
            {activeTab === "pasar" && (
              <div className="space-y-5">
                {/* Score Breakdown Pills */}
                <div className="animate-stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    {
                      label: "Kesehatan Margin",
                      val: analysis.breakdown.marginScore,
                      weight: "35%",
                    },
                    {
                      label: "Daya Saing Harga",
                      val: analysis.breakdown.priceScore,
                      weight: "25%",
                    },
                    {
                      label: "Ruang Persaingan",
                      val: analysis.breakdown.competitionScore,
                      weight: "20%",
                    },
                    {
                      label: "Indeks Tren Niche",
                      val: analysis.breakdown.trendScore,
                      weight: "20%",
                    },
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

                {/* Price Comparison Bar Chart */}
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
                            <Cell key={idx} fill={entry.isUser ? "#5266EB" : "#77BECF"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Competitor List + Manual Add Form */}
                <div className="mercury-card rounded-3xl p-5 sm:p-6">
                  <h3 className="text-base font-medium text-strong">
                    Daftar Produk Kompetitor ({analysis.competitors.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-muted">
                    Tambahkan sampel produk dari Shopee/Tokopedia yang Anda amati agar skor dan
                    median harga makin akurat.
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
                      className="mercury-btn-primary inline-flex h-9 items-center justify-center gap-1 rounded-xl px-3 text-xs font-medium sm:col-span-2"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tambah</span>
                    </button>
                  </form>

                  <ul className="mt-4 divide-y divide-line/10 rounded-2xl border border-line/10">
                    {analysis.competitors.map((comp) => (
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

            {/* TAB 2: Online Break-Even Simulator */}
            {activeTab === "bep" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleCalculateBep}
                  className="mercury-card rounded-3xl p-5 sm:p-6 lg:col-span-6"
                >
                  <h3 className="text-lg font-medium text-strong">
                    Simulasi Balik Modal Toko Online
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    Otomatis memotong biaya admin marketplace ({analysis.marketplaceFeePct}%), iklan
                    ({analysis.adsPct}%), dan packing ({formatRupiah(analysis.packingCostPerUnit)}).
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

                  {bepError && (
                    <p role="alert" className="mt-3 text-xs text-danger">
                      {bepError}
                    </p>
                  )}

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
                        Isi target penjualan harian Anda untuk melihat proyeksi omzet, potongan
                        biaya marketplace, laba bersih, dan estimasi balik modal.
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
                            Belum balik modal dengan asumsi saat ini. Naikkan harga jual, tekan HPP
                            / iklan, atau tingkatkan target penjualan harian.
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

            {/* TAB 3: AI Business Advisor */}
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
                        AI membaca skor peluang online ({analysis.score}/100), margin bersih setelah
                        potongan admin ({formatRupiah(analysis.netMarginPerUnit)}/unit), median
                        harga pasar ({formatRupiah(analysis.priceStats.median)})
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
                        Strategi Bisnis — {analysis.businessIdea}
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

            {/* TAB 4: Online Permit Checklist */}
            {activeTab === "izin" && (
              <div className="mercury-card rounded-3xl p-5 sm:p-6">
                <h3 className="text-lg font-medium text-strong">
                  Checklist Izin & Persiapan Toko Online — {analysis.nicheLabel}
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Diverifikasi pada {analysis.diverifikasiPada}. Centang poin yang sudah Anda
                  siapkan.
                </p>

                <div className="mt-4 space-y-3">
                  {analysis.permits.map((item) => {
                    const key = `${analysis.nicheId}:${item.nama}`;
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
                            onChange={(e) => {
                              saveOnlinePermits({ ...checkedPermits, [key]: e.target.checked });
                            }}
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
            )}
          </div>
        </div>
      )}

      {/* Local Online History */}
      {history.length > 0 && (
        <section className="pt-4">
          <h3 className="text-base font-medium text-strong">Riwayat Analisis Online</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => {
              const tone = getOnlineScoreTone(item.score);
              return (
                <div
                  key={item.id}
                  className="mercury-card mercury-card-hover flex flex-col justify-between rounded-2xl p-4"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAnalysis(item);
                      setAiAdvice(null);
                      setAiProvider(null);
                      setAiNotice(null);
                      setBepResult(null);
                      setBepError(null);
                      setActiveTab("pasar");
                    }}
                    className="flex w-full flex-col items-start text-left"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                        <ShoppingBag className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                        <span>{item.nicheLabel}</span>
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums",
                          tone.bg,
                          tone.text,
                          tone.border,
                        )}
                      >
                        Skor {item.score}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-1 text-sm font-medium text-strong">
                      {item.businessIdea}
                    </p>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                      Harga {formatRupiah(item.plannedPrice)} · Margin{" "}
                      {formatRupiah(item.netMarginPerUnit)}/unit
                    </p>
                  </button>
                  <div className="mt-3 flex items-center justify-between border-t border-line/10 pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAnalysis(item);
                        setAiAdvice(null);
                        setAiProvider(null);
                        setAiNotice(null);
                        setBepResult(null);
                        setBepError(null);
                        setActiveTab("pasar");
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft hover:text-strong"
                    >
                      <span>Buka Analisis</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteOnlineHistory(item.id);
                        if (analysis?.id === item.id) {
                          setAnalysis(null);
                        }
                      }}
                      aria-label={`Hapus riwayat ${item.businessIdea}`}
                      className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger-strong/20 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export function ModeSwitcherCards({
  mode,
  onChangeMode,
}: {
  mode: "offline" | "online";
  onChangeMode: (next: "offline" | "online") => void;
}) {
  return (
    <div className="mercury-card rounded-3xl p-5 sm:p-7">
      <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
        Langkah 1 · Model Usaha
      </span>
      <h2 className="mt-1 text-xl font-medium text-strong sm:text-2xl">
        Usaha seperti apa yang ingin Anda bangun?
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChangeMode("offline")}
          aria-pressed={mode === "offline"}
          className={cn(
            "group mercury-card-hover flex items-start gap-4 rounded-2xl border p-4 text-left transition-[border-color,background-color,box-shadow,transform] duration-250 ease-out active:scale-[0.985] sm:p-5",
            mode === "offline"
              ? "border-accent bg-accent/20 shadow-[0_8px_24px_color-mix(in_oklab,var(--accent)_18%,transparent)]"
              : "border-line/10 bg-raised hover:border-accent-soft/40",
          )}
        >
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 ease-out motion-safe:group-hover:scale-110",
              mode === "offline"
                ? "bg-accent text-white shadow-sm"
                : "bg-accent/25 text-accent-soft",
            )}
          >
            <Store className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-base font-medium text-strong">Usaha Offline (Lokasi Fisik)</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Buka ruko, kafe, warung, laundry, atau kios fisik—analisis peta lokasi, kepadatan
              sekitar, dan sumber pelanggan di radius 0,5–2 km.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeMode("online")}
          aria-pressed={mode === "online"}
          className={cn(
            "group mercury-card-hover flex items-start gap-4 rounded-2xl border p-4 text-left transition-[border-color,background-color,box-shadow,transform] duration-250 ease-out active:scale-[0.985] sm:p-5",
            mode === "online"
              ? "border-accent bg-accent/20 shadow-[0_8px_24px_color-mix(in_oklab,var(--accent)_18%,transparent)]"
              : "border-line/10 bg-raised hover:border-accent-soft/40",
          )}
        >
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 ease-out motion-safe:group-hover:scale-110",
              mode === "online"
                ? "bg-accent text-white shadow-sm"
                : "bg-accent/25 text-accent-soft",
            )}
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-base font-medium text-strong">Usaha Online (Shopee / Tokopedia)</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Jualan produk di marketplace—cek 20 niche tren + harga pasar, hitung potongan admin &
              iklan, BEP online, serta strategi AI Advisor.
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
