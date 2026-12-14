"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  CakeSlice,
  Check,
  Coffee,
  Gift,
  Leaf,
  Loader2,
  Plus,
  Search,
  Shirt,
  Smartphone,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { OnboardingBanner } from "@/components/planning/OnboardingBanner";
import {
  PLANNER_SEARCH_EVENT,
  type PlannerSearchSelectEvent,
} from "@/components/planning/PlannerSearchDialog";
import { PlanningPanel } from "@/components/planning/PlanningWorkspace";
import { saveUserOnlinePlan } from "@/lib/auth/client";
import {
  clearDraft,
  loadDraft,
  saveDraft,
  setDraftStatus,
  type OnlineDraft,
} from "@/lib/client/drafts";
import { cn, formatRupiah } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { saveOnlineHistory } from "@/lib/client/onlineStorage";
import type { OnlineAnalysisResult, OnlinePlatform } from "@/lib/online/types";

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

function getPlatformLabel(platform: OnlinePlatform, locale: "id" | "en"): string {
  if (platform === "shopee") return "Shopee";
  if (platform === "tokopedia") return "Tokopedia";
  return tx(locale, "Keduanya", "Both");
}

const NICHE_ICONS: LucideIcon[] = [CakeSlice, Coffee, Leaf, Shirt, Gift, Smartphone];
const NICHE_ACCENTS = ["#FC9B6F", "#9CB4E8", "#77C599", "#A89CE8", "#F2B880", "#77BECF"] as const;

function CostField({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
  min = 0,
  max,
  step,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  step?: string;
}) {
  return (
    <label
      htmlFor={id}
      className="block rounded-[16px] border border-line/10 bg-line/[0.03] px-3 py-1.5 transition-colors focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/15"
    >
      <span className="block text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
        {label}
      </span>
      <span className="mt-0.5 flex items-baseline gap-1">
        {prefix && <span className="text-[11px] text-muted">{prefix}</span>}
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-5 min-w-0 flex-1 bg-transparent text-sm font-medium tabular-nums text-strong focus:outline-none"
        />
        {suffix && <span className="text-[11px] text-muted">{suffix}</span>}
      </span>
    </label>
  );
}

export function OnlinePlanner() {
  const router = useRouter();
  const { locale } = useLocale();
  const comboboxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const draftHydratedRef = useRef(false);

  const {
    data: benchmarksData,
    isLoading: isLoadingBenchmarks,
    isError: isBenchmarksError,
  } = useQuery<BenchmarksResponse>({
    queryKey: ["online", "benchmarks"],
    queryFn: async () => {
      const res = await fetch("/api/online/benchmarks");
      if (!res.ok) throw new Error("Gagal memuat benchmark online");
      return (await res.json()) as BenchmarksResponse;
    },
    staleTime: 5 * 60_000,
  });

  const niches = useMemo(() => benchmarksData?.niches ?? [], [benchmarksData]);

  const [initialDraft] = useState<OnlineDraft | null>(() => loadDraft<OnlineDraft>("online"));
  const [nicheSearch, setNicheSearch] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const [selectedNicheId, setSelectedNicheId] = useState(
    () => initialDraft?.nicheId || "fashion-muslim",
  );
  const [businessIdea, setBusinessIdea] = useState(() => initialDraft?.businessIdea ?? "");
  const [platform, setPlatform] = useState<OnlinePlatform>(
    () => initialDraft?.platform ?? "keduanya",
  );
  const [plannedPrice, setPlannedPrice] = useState(() => initialDraft?.plannedPrice ?? "45000");
  const [hppPerUnit, setHppPerUnit] = useState(() => initialDraft?.hppPerUnit ?? "20000");
  const [packingCost, setPackingCost] = useState(
    () => initialDraft?.packingCostPerUnit ?? "2500",
  );
  const [adsPct, setAdsPct] = useState(() => initialDraft?.adsPct ?? "5");
  const [useLiveSerpApi, setUseLiveSerpApi] = useState(
    () => initialDraft?.useLiveSerpApi ?? false,
  );

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialDraft) {
      setDraftStatus("idle", null);
    }
    draftHydratedRef.current = true;
  }, [initialDraft]);

  useEffect(() => {
    if (!draftHydratedRef.current) return;
    setDraftStatus("saving");
    const timer = setTimeout(() => {
      saveDraft<OnlineDraft>("online", {
        businessIdea,
        nicheId: selectedNicheId,
        platform,
        plannedPrice,
        hppPerUnit,
        packingCostPerUnit: packingCost,
        adsPct,
        useLiveSerpApi,
        savedAt: new Date().toISOString(),
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [
    businessIdea,
    selectedNicheId,
    platform,
    plannedPrice,
    hppPerUnit,
    packingCost,
    adsPct,
    useLiveSerpApi,
  ]);

  useEffect(() => {
    function handleSearchEvent(event: Event) {
      const detail = (event as CustomEvent<PlannerSearchSelectEvent>).detail;
      if (!detail) return;
      if (detail.type === "niche") {
        const matched = niches.find((n) => n.id === detail.nicheId);
        setSelectedNicheId(detail.nicheId);
        if (matched) {
          setNicheSearch(matched.label);
          setBusinessIdea(matched.contohProduk.split(",")[0]?.trim() || matched.label);
        }
      } else if (detail.type === "reset-draft") {
        clearDraft("online");
        setSelectedNicheId("fashion-muslim");
        setBusinessIdea("");
        setNicheSearch("");
        setPlatform("keduanya");
        setPlannedPrice("45000");
        setHppPerUnit("20000");
        setPackingCost("2500");
        setAdsPct("5");
        setUseLiveSerpApi(false);
      }
    }
    window.addEventListener(PLANNER_SEARCH_EVENT, handleSearchEvent);
    return () => window.removeEventListener(PLANNER_SEARCH_EVENT, handleSearchEvent);
  }, [niches]);

  const filteredNiches = useMemo(() => {
    const q = nicheSearch.trim().toLowerCase();
    if (!q) return niches;
    return niches.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        n.contohProduk.toLowerCase().includes(q) ||
        n.id.toLowerCase().includes(q),
    );
  }, [niches, nicheSearch]);

  const dropdownNiches = useMemo(() => filteredNiches.slice(0, 8), [filteredNiches]);

  const selectedNicheMeta = useMemo(
    () => niches.find((n) => n.id === selectedNicheId) ?? null,
    [niches, selectedNicheId],
  );

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (comboboxRef.current && !comboboxRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function selectNicheSuggestion(niche: NicheOption) {
    const firstProduct = niche.contohProduk.split(",")[0]?.trim() || niche.label;
    setSelectedNicheId(niche.id);
    setBusinessIdea(firstProduct);
    setNicheSearch(niche.label);
    setIsDropdownOpen(false);
    setHighlightedIndex(0);
  }

  function selectCustomIdea(customQuery: string) {
    const trimmed = customQuery.trim();
    setSelectedNicheId("lainnya");
    if (trimmed) {
      setBusinessIdea(trimmed);
    }
    setNicheSearch(trimmed);
    setIsDropdownOpen(false);
    setHighlightedIndex(0);
  }

  function handleComboboxKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const totalOptions = dropdownNiches.length + 1; // +1 for Custom SerpAPI option
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setHighlightedIndex(0);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % totalOptions);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setHighlightedIndex(totalOptions - 1);
      } else {
        setHighlightedIndex((prev) => (prev - 1 + totalOptions) % totalOptions);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        return;
      }
      if (highlightedIndex < dropdownNiches.length) {
        const chosen = dropdownNiches[highlightedIndex];
        if (chosen) selectNicheSuggestion(chosen);
      } else {
        selectCustomIdea(nicheSearch);
      }
    } else if (e.key === "Escape") {
      setIsDropdownOpen(false);
    }
  }

  const marketplaceFeePct = useMemo(() => {
    const shopeeFee = selectedNicheMeta?.feePct.shopee ?? 7.5;
    const tokpedFee = selectedNicheMeta?.feePct.tokopedia ?? 6.5;
    const feePct =
      platform === "shopee"
        ? shopeeFee
        : platform === "tokopedia"
          ? tokpedFee
          : (shopeeFee + tokpedFee) / 2;
    return Number(feePct.toFixed(1));
  }, [platform, selectedNicheMeta]);

  // Live deterministic net-margin preview so the user sees immediate financial feedback
  const liveMarginPreview = useMemo(() => {
    const price = Number(plannedPrice);
    const hpp = Number(hppPerUnit);
    const pack = Number(packingCost || "0");
    const ads = Number(adsPct || "0");
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(hpp) || hpp < 0) {
      return null;
    }
    const netUnit = Math.round(price - hpp - pack - (price * (marketplaceFeePct + ads)) / 100);
    const netPct = Number(((netUnit / price) * 100).toFixed(1));
    return { netUnit, netPct, feePct: marketplaceFeePct };
  }, [plannedPrice, hppPerUnit, packingCost, adsPct, marketplaceFeePct]);

  const marginParts = useMemo(() => {
    const price = Number(plannedPrice);
    const hpp = Number(hppPerUnit);
    const pack = Number(packingCost || "0");
    const ads = Number(adsPct || "0");
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(hpp) || hpp < 0) {
      return null;
    }
    const feeAmount = (price * marketplaceFeePct) / 100;
    const adsAmount = (price * ads) / 100;
    const otherCost = Math.round(pack + feeAmount + adsAmount);
    const hppPct = Math.max(0, Math.min(100, (hpp / price) * 100));
    const packingPct = Math.max(0, Math.min(100, (pack / price) * 100));
    const costPct = Math.max(0, Math.min(100, ((feeAmount + adsAmount) / price) * 100));
    const marginPct = Math.max(0, 100 - hppPct - packingPct - costPct);
    return { otherCost, hppPct, packingPct, costPct, marginPct };
  }, [plannedPrice, hppPerUnit, packingCost, adsPct, marketplaceFeePct]);

  async function runAnalysis() {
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
      setAnalyzeError("Masukkan HPP / modal produk per unit yang valid (>= Rp 0).");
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
        }),
      });

      if (res.status === 401) {
        router.push("/masuk?next=/planning/online");
        return;
      }

      const json = (await res.json()) as { analysis?: OnlineAnalysisResult; error?: string };
      if (!res.ok || !json.analysis) {
        throw new Error(json.error || "Gagal menganalisis peluang usaha online.");
      }

      await saveUserOnlinePlan({ analysis: json.analysis });
      saveOnlineHistory(json.analysis);
      clearDraft("online");
      router.push(`/dashboard?plan=online:${json.analysis.id}`);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Terjadi kesalahan saat analisis.");
      setIsAnalyzing(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void runAnalysis();
  }

  const potentialScore = selectedNicheMeta?.trendScore ?? 0;
  const priceLabel =
    Number.isFinite(Number(plannedPrice)) && Number(plannedPrice) > 0
      ? formatRupiah(Number(plannedPrice), locale)
      : tx(locale, "Belum diisi", "Not set");
  const hppLabel =
    Number.isFinite(Number(hppPerUnit)) && Number(hppPerUnit) >= 0
      ? formatRupiah(Number(hppPerUnit), locale)
      : tx(locale, "Belum diisi", "Not set");

  return (
    <div>
      <OnboardingBanner
        surface="online"
        titleId="Panduan cepat Mode Online"
        titleEn="Quick guide for Online Mode"
        stepsId={[
          "Pilih atau cari niche produk marketplace",
          "Tentukan platform (Shopee/Tokopedia/Keduanya) & atur harga jual, HPP, packing, iklan",
          "Klik Mulai Analisis untuk cek margin bersih, kompetitor & BEP (Ctrl+K untuk cari cepat)",
        ]}
        stepsEn={[
          "Pick or search a marketplace product niche",
          "Select platform (Shopee/Tokopedia/Both) & enter price, COGS, packing, ads",
          "Click Start Analysis to check net margin, competitors & BEP (Ctrl+K for quick search)",
        ]}
      />
      <form
        onSubmit={handleFormSubmit}
        className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_390px]"
      >
        <PlanningPanel className="min-w-0 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-medium tracking-[-0.01em] text-strong sm:text-xl">
              {tx(locale, "Temukan niche yang layak", "Find a viable niche")}
            </h2>
            <p className="mt-1 max-w-[52ch] text-xs leading-relaxed text-muted">
              {tx(
                locale,
                "Cari ceruk pasar, pilih marketplace, lalu uji harga dan margin.",
                "Search market niches, pick a marketplace, and test price and margin.",
              )}
            </p>
          </div>

        <div className="mt-4">
          <label htmlFor="niche-combobox" className="sr-only">
            {tx(locale, "Cari niche atau produk", "Search niche or product")}
          </label>
          <div ref={comboboxRef} className="relative">
            <div
              className={cn(
                "flex h-11 items-center gap-2 rounded-[18px] border border-line/10 bg-line/[0.04] pl-4 pr-1.5 transition-colors",
                isDropdownOpen
                  ? "border-accent/60 ring-2 ring-accent/15"
                  : "focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/15",
              )}
            >
              <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                id="niche-combobox"
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={isDropdownOpen}
                aria-controls="niche-suggestions-listbox"
                aria-activedescendant={
                  isDropdownOpen ? `niche-option-${highlightedIndex}` : undefined
                }
                value={nicheSearch}
                onFocus={() => {
                  setIsDropdownOpen(true);
                  setHighlightedIndex(0);
                }}
                onChange={(e) => {
                  setNicheSearch(e.target.value);
                  setIsDropdownOpen(true);
                  setHighlightedIndex(0);
                }}
                onKeyDown={handleComboboxKeyDown}
                placeholder={tx(
                  locale,
                  "Cari niche, produk, atau kata kunci...",
                  "Search niche, product, or keyword...",
                )}
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-strong placeholder:text-muted/60 focus:outline-none"
              />
              {nicheSearch && (
                <button
                  type="button"
                  aria-label={tx(locale, "Hapus kata kunci pencarian", "Clear search keyword")}
                  onClick={() => {
                    setNicheSearch("");
                    setHighlightedIndex(0);
                    inputRef.current?.focus();
                  }}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-line/10 hover:text-strong"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsDropdownOpen(true);
                  inputRef.current?.focus();
                }}
                className="mercury-btn-primary inline-flex h-9 shrink-0 items-center rounded-full px-4 text-xs font-medium"
              >
                {tx(locale, "Riset", "Search")}
              </button>
            </div>

            {isDropdownOpen && (
              <div
                id="niche-suggestions-listbox"
                role="listbox"
                aria-label={tx(locale, "Saran niche usaha online", "Online business niche suggestions")}
                className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-[16px] border border-line/10 bg-surface/95 shadow-[0_18px_44px_rgba(0,0,0,0.3)] backdrop-blur-2xl"
              >
                {isLoadingBenchmarks ? (
                  <div className="flex items-center gap-2 px-4 py-3.5 text-xs text-muted">
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin text-accent-soft"
                      aria-hidden="true"
                    />
                    <span>{tx(locale, "Memuat saran...", "Loading suggestions...")}</span>
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto py-1">
                    {dropdownNiches.map((niche, idx) => {
                      const isActive = selectedNicheId === niche.id;
                      const isHighlighted = highlightedIndex === idx;
                      return (
                        <button
                          key={niche.id}
                          id={`niche-option-${idx}`}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectNicheSuggestion(niche);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors",
                            isHighlighted
                              ? "bg-line/[0.06]"
                              : "bg-transparent hover:bg-line/[0.04]",
                          )}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-xs font-medium text-strong">
                                {niche.label}
                              </span>
                              {isActive && (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-accent-soft"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-muted">
                              {niche.contohProduk}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-line/10 bg-line/[0.04] px-2 py-0.5 font-mono text-[10px] tabular-nums text-accent-soft">
                            {tx(locale, "Tren", "Trend")} {niche.trendScore}
                          </span>
                        </button>
                      );
                    })}

                    <button
                      id={`niche-option-${dropdownNiches.length}`}
                      type="button"
                      role="option"
                      aria-selected={selectedNicheId === "lainnya"}
                      onMouseEnter={() => setHighlightedIndex(dropdownNiches.length)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectCustomIdea(nicheSearch);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 border-t border-line/10 px-4 py-2.5 text-left transition-colors",
                        highlightedIndex === dropdownNiches.length
                          ? "bg-line/[0.06]"
                          : "bg-transparent hover:bg-line/[0.04]",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Plus
                          className="h-3.5 w-3.5 shrink-0 text-accent-soft"
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-medium text-accent-soft">
                          {nicheSearch.trim()
                            ? tx(
                                locale,
                                `Gunakan "${nicheSearch.trim()}" sebagai produk custom`,
                                `Use "${nicheSearch.trim()}" as custom product`,
                              )
                            : tx(locale, "Lainnya / produk custom", "Other / custom product")}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted">
                        {tx(locale, "Cek SerpAPI", "Check SerpAPI")}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {isBenchmarksError && (
            <div
              role="alert"
              className="mt-2 rounded-xl border border-danger/30 bg-danger-strong/15 px-3.5 py-2.5 text-xs text-danger"
            >
              {tx(
                locale,
                "Gagal memuat daftar saran niche. Anda tetap bisa mengetik produk custom.",
                "Failed to load niche suggestions. You can still enter a custom product.",
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-strong">
            {tx(locale, "Niche populer", "Popular niches")}
          </span>
          <button
            type="button"
            onClick={() => {
              setNicheSearch("");
              setIsDropdownOpen(true);
              setHighlightedIndex(0);
              inputRef.current?.focus();
            }}
            className="text-xs font-medium text-accent-soft transition-colors hover:text-strong"
          >
            {tx(locale, "Lihat semua", "View all")}
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {isLoadingBenchmarks
            ? Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[78px] animate-pulse rounded-[16px] border border-line/10 bg-line/[0.03]"
                />
              ))
            : niches.slice(0, 6).map((niche, index) => {
                const Icon = NICHE_ICONS[index % NICHE_ICONS.length] ?? Sparkles;
                const accentHex = NICHE_ACCENTS[index % NICHE_ACCENTS.length] ?? "#9CB4E8";
                const active = selectedNicheId === niche.id;
                return (
                  <button
                    key={niche.id}
                    type="button"
                    onClick={() => selectNicheSuggestion(niche)}
                    aria-pressed={active}
                    className={cn(
                      "group rounded-[16px] border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                      active
                        ? "border-accent/50 bg-accent/[0.12]"
                        : "border-line/10 bg-line/[0.03] hover:border-line/20 hover:bg-line/[0.05]",
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors"
                        style={{
                          backgroundColor: `${accentHex}1F`,
                          color: accentHex,
                        }}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-medium text-strong">
                            {niche.label}
                          </span>
                          <span
                            className="shrink-0 font-mono text-[11px] font-medium tabular-nums"
                            style={{ color: accentHex }}
                          >
                            {niche.trendScore}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[10px] text-muted">
                          {niche.contohProduk}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-line/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(0, Math.min(100, niche.trendScore))}%`,
                          backgroundColor: accentHex,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
          {!isLoadingBenchmarks && niches.length === 0 && (
            <div className="col-span-full rounded-[16px] border border-line/10 bg-line/[0.03] px-4 py-5 text-center text-xs text-muted">
              {tx(
                locale,
                "Belum ada niche yang bisa ditampilkan. Tulis produk custom untuk melanjutkan.",
                "No niches to display yet. Enter a custom product to continue.",
              )}
            </div>
          )}
        </div>

        <fieldset className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <legend className="text-xs font-medium text-strong">Marketplace</legend>
            <span className="font-mono text-[10px] text-muted tabular-nums">
              {tx(locale, "Admin", "Fee")} {marketplaceFeePct}%
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-full border border-line/10 bg-line/[0.03] p-1">
            {(["shopee", "tokopedia", "keduanya"] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={platform === p}
                onClick={() => setPlatform(p)}
                className={cn(
                  "h-9 rounded-full text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                  platform === p
                    ? "bg-accent text-white"
                    : "text-muted hover:bg-line/[0.05] hover:text-strong",
                )}
              >
                {getPlatformLabel(p, locale)}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-strong">
            {tx(locale, "Asumsi biaya", "Cost assumptions")}
          </span>
          <label
            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-muted"
            title={tx(locale, "Perkaya dengan harga live SerpAPI", "Enrich with live SerpAPI prices")}
          >
            <input
              type="checkbox"
              checked={useLiveSerpApi || selectedNicheId === "lainnya"}
              disabled={selectedNicheId === "lainnya"}
              onChange={(e) => setUseLiveSerpApi(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-accent"
            />
            {tx(locale, "Harga live SerpAPI", "Live SerpAPI prices")}
          </label>
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CostField
            id="online-price"
            label={tx(locale, "Harga jual", "Selling price")}
            value={plannedPrice}
            onChange={setPlannedPrice}
            prefix="Rp"
            min={100}
          />
          <CostField
            id="online-hpp"
            label={tx(locale, "HPP", "COGS")}
            value={hppPerUnit}
            onChange={setHppPerUnit}
            prefix="Rp"
          />
          <CostField
            id="online-packing"
            label="Packing"
            value={packingCost}
            onChange={setPackingCost}
            prefix="Rp"
          />
          <CostField
            id="online-ads"
            label={tx(locale, "Iklan / order", "Ads / order")}
            value={adsPct}
            onChange={setAdsPct}
            suffix="%"
            max={60}
            step="0.5"
          />
        </div>
      </PlanningPanel>

      <div className="flex min-w-0 flex-col gap-3">
        <PlanningPanel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-medium text-strong">
                {tx(locale, "Potensi", "Potential")}
              </h3>
              <p className="mt-0.5 truncate text-[11px] text-muted">
                {selectedNicheMeta?.label ?? tx(locale, "Produk custom", "Custom product")} ·{" "}
                {getPlatformLabel(platform, locale)}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center rounded-full border border-success/20 bg-success/10 px-2.5 py-1 font-mono text-[10px] text-success tabular-nums">
              {tx(locale, "Skor", "Score")} {selectedNicheMeta ? selectedNicheMeta.trendScore : "-"}
            </span>
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>{tx(locale, "Peluang pasar", "Market potential")}</span>
              <span className="font-mono font-medium text-strong tabular-nums">
                {potentialScore}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line/10">
              <div
                className="h-full rounded-full bg-success"
                style={{ width: `${Math.max(0, Math.min(100, potentialScore))}%` }}
              />
            </div>
          </div>

          <dl className="mt-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">{tx(locale, "Biaya admin", "Admin fee")}</dt>
              <dd className="font-mono font-medium text-strong tabular-nums">
                {marketplaceFeePct}%
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">{tx(locale, "Acuan harga", "Price reference")}</dt>
              <dd className="font-medium text-strong">
                {useLiveSerpApi || selectedNicheId === "lainnya" ? "SerpAPI Live" : "Benchmark"}
              </dd>
            </div>
          </dl>
        </PlanningPanel>

        <PlanningPanel className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-medium text-strong">
              {tx(locale, "Simulasi margin", "Margin simulation")}
            </h3>
            {liveMarginPreview && (
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[10px] tabular-nums",
                  liveMarginPreview.netUnit > 0
                    ? "border-success/20 bg-success/10 text-success"
                    : "border-danger/20 bg-danger-strong/15 text-danger",
                )}
              >
                Margin {liveMarginPreview.netPct}%
              </span>
            )}
          </div>

          <div className="mt-2 flex items-baseline gap-1">
            <p className="text-2xl font-medium tracking-[-0.03em] text-strong tabular-nums">
              {liveMarginPreview
                ? formatRupiah(liveMarginPreview.netUnit, locale)
                : tx(locale, "Belum diisi", "Not set")}
            </p>
            <span className="text-[11px] text-muted">/ unit</span>
          </div>

          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-line/10">
            {marginParts ? (
              <>
                <div className="h-full bg-accent" style={{ width: `${marginParts.hppPct}%` }} />
                <div className="h-full bg-info" style={{ width: `${marginParts.packingPct}%` }} />
                <div className="h-full bg-warning" style={{ width: `${marginParts.costPct}%` }} />
                <div className="h-full bg-success" style={{ width: `${marginParts.marginPct}%` }} />
              </>
            ) : (
              <div className="h-full w-full bg-line/10" />
            )}
          </div>

          <dl className="mt-3 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">{tx(locale, "HPP", "COGS")}</dt>
              <dd className="font-mono font-medium text-strong tabular-nums">{hppLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">{tx(locale, "Biaya lain", "Other costs")}</dt>
              <dd className="font-mono font-medium text-strong tabular-nums">
                {marginParts
                  ? formatRupiah(marginParts.otherCost, locale)
                  : tx(locale, "Belum diisi", "Not set")}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line/10 pt-1.5">
              <dt className="text-muted">{tx(locale, "Margin bersih", "Net margin")}</dt>
              <dd
                className={cn(
                  "font-mono font-medium tabular-nums",
                  liveMarginPreview && liveMarginPreview.netUnit <= 0
                    ? "text-danger"
                    : "text-success",
                )}
              >
                {liveMarginPreview
                  ? formatRupiah(liveMarginPreview.netUnit, locale)
                  : tx(locale, "Belum diisi", "Not set")}
              </dd>
            </div>
          </dl>
        </PlanningPanel>

        <PlanningPanel className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-medium text-strong">
              {tx(locale, "Rencana produk", "Product plan")}
            </h3>
            <span className="text-[10px] font-medium text-accent-soft">
              {tx(locale, "Ubah", "Edit")}
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            <div>
              <label
                htmlFor="online-idea"
                className="block text-[9px] font-medium uppercase tracking-[0.12em] text-muted"
              >
                {tx(locale, "Produk", "Product")}
              </label>
              <input
                id="online-idea"
                type="text"
                value={businessIdea}
                onChange={(e) => setBusinessIdea(e.target.value)}
                placeholder={
                  selectedNicheMeta
                    ? selectedNicheMeta.contohProduk.split(",")[0]
                    : tx(locale, "Tulis nama produk...", "Enter product name...")
                }
                className="mt-1 h-9 w-full rounded-xl border border-line/10 bg-line/[0.04] px-3 text-xs font-medium text-strong placeholder:text-muted/55 focus-visible:outline-2 focus-visible:outline-accent-soft"
              />
            </div>

            <dl className="divide-y divide-line/10 border-t border-line/10 text-[11px]">
              <div className="flex items-center justify-between gap-3 py-1.5">
                <dt className="text-muted">Niche</dt>
                <dd className="max-w-[58%] truncate text-right font-medium text-strong">
                  {selectedNicheMeta?.label ?? tx(locale, "Produk custom", "Custom product")}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-1.5">
                <dt className="text-muted">{tx(locale, "Harga jual", "Selling price")}</dt>
                <dd className="font-mono font-medium text-strong tabular-nums">{priceLabel}</dd>
              </div>
            </dl>
          </div>
        </PlanningPanel>

        <div className="space-y-2">
          {analyzeError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-strong/20 p-3 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{analyzeError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isAnalyzing}
            aria-busy={isAnalyzing}
            className="mercury-btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-[18px] px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft disabled:opacity-65"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{tx(locale, "Menganalisis pasar online...", "Analyzing online market...")}</span>
              </>
            ) : (
              <>
                <span>{tx(locale, "Mulai Analisis", "Start Analysis")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
          <p className="text-center text-[10px] text-muted">
            {tx(locale, "Simulasi margin disimpan otomatis sebagai draft", "Margin simulation auto-saved as draft")}
          </p>
        </div>
      </div>
    </form>
    </div>
  );
}
