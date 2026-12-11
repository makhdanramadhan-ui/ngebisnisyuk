"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, Check, Loader2, Plus, RotateCcw, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { cn, formatRupiah } from "@/lib/client/format";
import { saveOnlineHistory } from "@/lib/client/onlineStorage";
import type { OnlineAnalysisResult, OnlinePlatform } from "@/lib/online/types";

type NicheOption = {
  id: string;
  label: string;
  contohProduk: string;
  trendScore: number;
  feePct: { shopee: number; tokopedia: number };
  medianPrice?: number;
};

type BenchmarksResponse = {
  diverifikasiPada: string;
  sumberTarif: string;
  serpApiEnabled: boolean;
  niches: NicheOption[];
};

function computeDefaultHpp(medianPrice: number): number {
  return Math.max(1000, Math.round((medianPrice * 0.5) / 500) * 500);
}

export function OnlinePlanner() {
  const router = useRouter();
  const comboboxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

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

  const [nicheSearch, setNicheSearch] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const [selectedNicheId, setSelectedNicheId] = useState("fashion-muslim");
  const [businessIdea, setBusinessIdea] = useState("Hijab Voal Premium");
  const [platform, setPlatform] = useState<OnlinePlatform>("keduanya");
  const [plannedPrice, setPlannedPrice] = useState("39000");
  const [hppPerUnit, setHppPerUnit] = useState("19500");
  const [packingCost, setPackingCost] = useState("2500");
  const [adsPct, setAdsPct] = useState("5");
  const [useLiveSerpApi, setUseLiveSerpApi] = useState(false);

  // Track which fields were manually edited so autofill never clobbers user typing
  const [manualEdits, setManualEdits] = useState({
    idea: false,
    price: false,
    hpp: false,
  });
  const [autoFillSource, setAutoFillSource] = useState<string | null>("Fashion & Hijab");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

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

  const dropdownNiches = useMemo(() => filteredNiches.slice(0, 7), [filteredNiches]);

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

  function applyNicheAutofill(niche: NicheOption, forceAll = false) {
    const firstProduct = niche.contohProduk.split(",")[0]?.trim() || niche.label;
    const median = niche.medianPrice ?? 45000;
    const suggestedHpp = computeDefaultHpp(median);

    setSelectedNicheId(niche.id);
    if (forceAll || !manualEdits.idea) {
      setBusinessIdea(firstProduct);
    }
    if (forceAll || !manualEdits.price) {
      setPlannedPrice(String(median));
    }
    if (forceAll || !manualEdits.hpp) {
      setHppPerUnit(String(suggestedHpp));
    }
    if (forceAll) {
      setManualEdits({ idea: false, price: false, hpp: false });
    }
    setAutoFillSource(niche.label);
    setNicheSearch("");
    setIsDropdownOpen(false);
    setHighlightedIndex(0);
  }

  function applyCustomIdea(customQuery: string) {
    const trimmed = customQuery.trim();
    setSelectedNicheId("lainnya");
    if (trimmed) {
      setBusinessIdea(trimmed);
      setManualEdits((prev) => ({ ...prev, idea: true }));
    }
    setAutoFillSource(null);
    setNicheSearch("");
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
    } else if (e.key === "Enter" && isDropdownOpen) {
      e.preventDefault();
      if (highlightedIndex < dropdownNiches.length) {
        const chosen = dropdownNiches[highlightedIndex];
        if (chosen) applyNicheAutofill(chosen);
      } else {
        applyCustomIdea(nicheSearch);
      }
    } else if (e.key === "Escape") {
      setIsDropdownOpen(false);
    }
  }

  // Live deterministic net-margin preview so the user sees immediate financial feedback
  const liveMarginPreview = useMemo(() => {
    const price = Number(plannedPrice);
    const hpp = Number(hppPerUnit);
    const pack = Number(packingCost || "0");
    const ads = Number(adsPct || "0");
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(hpp) || hpp < 0) {
      return null;
    }
    const shopeeFee = selectedNicheMeta?.feePct.shopee ?? 7.5;
    const tokpedFee = selectedNicheMeta?.feePct.tokopedia ?? 6.5;
    const feePct =
      platform === "shopee"
        ? shopeeFee
        : platform === "tokopedia"
          ? tokpedFee
          : (shopeeFee + tokpedFee) / 2;
    const netUnit = Math.round(price - hpp - pack - (price * (feePct + ads)) / 100);
    const netPct = Number(((netUnit / price) * 100).toFixed(1));
    return { netUnit, netPct, feePct: Number(feePct.toFixed(1)) };
  }, [plannedPrice, hppPerUnit, packingCost, adsPct, platform, selectedNicheMeta]);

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

      saveOnlineHistory(json.analysis);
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

  const hasManualOverride = manualEdits.idea || manualEdits.price || manualEdits.hpp;

  return (
    <form onSubmit={handleFormSubmit} className="mercury-card rounded-3xl p-5 sm:p-7">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <h2 className="text-xl font-medium text-strong sm:text-2xl">
          Produk atau usaha online apa yang ingin Anda bangun?
        </h2>
        <span className="rounded-full border border-line/10 bg-raised px-3 py-1 text-xs text-muted tabular-nums">
          {niches.length} niche acuan + SerpAPI
        </span>
      </div>

      {/* Autocomplete Niche Combobox + Tag Chips */}
      <div className="mt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="niche-combobox" className="text-xs font-medium text-body">
            Cari Niche atau Produk (pilih dari saran untuk mengisi field otomatis)
          </label>
          {selectedNicheMeta ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent/15 px-2.5 py-0.5 text-[11px] font-medium text-strong">
              <Check className="h-3 w-3 text-accent-soft" aria-hidden="true" />
              <span>{selectedNicheMeta.label}</span>
              <span className="font-mono text-[10px] text-accent-soft tabular-nums">
                Tren {selectedNicheMeta.trendScore}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-line/15 bg-raised px-2.5 py-0.5 text-[11px] text-accent-soft">
              Mode Produk Custom (SerpAPI)
            </span>
          )}
        </div>

        {/* Combobox Input + Floating Suggestions */}
        <div ref={comboboxRef} className="relative">
          <div className="relative flex items-center rounded-xl border border-line/15 bg-raised transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
            <Search
              className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-muted"
              aria-hidden="true"
            />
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
              placeholder="Ketik niche atau contoh produk (mis. hijab, skincare, kopi, parfum, aksesoris)..."
              className="h-11 w-full bg-transparent px-3 text-sm text-strong placeholder:text-muted/60 focus:outline-none"
            />
            {nicheSearch && (
              <button
                type="button"
                aria-label="Hapus kata kunci pencarian"
                onClick={() => {
                  setNicheSearch("");
                  setHighlightedIndex(0);
                  inputRef.current?.focus();
                }}
                className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised-hover hover:text-strong"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {isDropdownOpen && (
            <div
              id="niche-suggestions-listbox"
              role="listbox"
              aria-label="Saran niche usaha online"
              className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-2xl border border-line/15 bg-surface shadow-[0_14px_34px_rgba(0,0,0,0.28)]"
            >
              {isLoadingBenchmarks ? (
                <div className="flex items-center gap-2 px-4 py-3.5 text-xs text-muted">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-accent-soft"
                    aria-hidden="true"
                  />
                  <span>Memuat saran niche...</span>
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
                          applyNicheAutofill(niche);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors",
                          isHighlighted ? "bg-raised-hover" : "bg-transparent hover:bg-raised",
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
                        <div className="flex shrink-0 items-center gap-2 tabular-nums">
                          {niche.medianPrice && (
                            <span className="hidden text-[11px] text-muted sm:inline">
                              ~{formatRupiah(niche.medianPrice)}
                            </span>
                          )}
                          <span className="rounded-full bg-line/10 px-2 py-0.5 font-mono text-[10px] text-accent-soft">
                            Tren {niche.trendScore}
                          </span>
                        </div>
                      </button>
                    );
                  })}

                  {/* Custom / SerpAPI option */}
                  <button
                    id={`niche-option-${dropdownNiches.length}`}
                    type="button"
                    role="option"
                    aria-selected={selectedNicheId === "lainnya"}
                    onMouseEnter={() => setHighlightedIndex(dropdownNiches.length)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applyCustomIdea(nicheSearch);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 border-t border-line/10 px-4 py-2.5 text-left transition-colors",
                      highlightedIndex === dropdownNiches.length
                        ? "bg-raised-hover"
                        : "bg-transparent hover:bg-raised",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Plus className="h-3.5 w-3.5 shrink-0 text-accent-soft" aria-hidden="true" />
                      <span className="truncate text-xs font-medium text-accent-soft">
                        {nicheSearch.trim()
                          ? `Gunakan "${nicheSearch.trim()}" sebagai Produk Custom`
                          : "Lainnya / Produk Custom"}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted">Cek live SerpAPI</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Error state if benchmark API failed */}
        {isBenchmarksError && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-strong/15 px-3.5 py-2.5 text-xs text-danger"
          >
            Gagal memuat daftar niche acuan. Anda tetap bisa mengetik produk custom di kolom atas.
          </div>
        )}

        {/* Compact Wrap-able Tag Chips (reference pattern: clean scannable pills, no scrollbox) */}
        {isLoadingBenchmarks ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="h-8 w-28 animate-pulse rounded-xl border border-line/10 bg-raised/60"
              />
            ))}
          </div>
        ) : (
          <div
            className="flex flex-wrap gap-1.5 pt-0.5"
            role="group"
            aria-label="Pilihan cepat niche"
          >
            {niches.map((niche) => {
              const active = selectedNicheId === niche.id;
              return (
                <button
                  key={niche.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyNicheAutofill(niche)}
                  className={cn(
                    "inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                    active
                      ? "border-accent bg-accent/18 font-medium text-strong"
                      : "border-line/12 bg-raised text-body hover:border-accent-soft/40 hover:bg-raised-hover hover:text-strong",
                  )}
                >
                  <span>{niche.label}</span>
                  {active && <Check className="h-3 w-3 text-accent-soft" aria-hidden="true" />}
                </button>
              );
            })}

            <button
              type="button"
              aria-pressed={selectedNicheId === "lainnya"}
              onClick={() => applyCustomIdea(nicheSearch)}
              className={cn(
                "inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                selectedNicheId === "lainnya"
                  ? "border-accent bg-accent/18 font-medium text-strong"
                  : "border-dashed border-line/20 bg-raised/70 text-accent-soft hover:border-accent-soft/50 hover:bg-raised-hover",
              )}
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Produk Custom</span>
            </button>
          </div>
        )}

        {/* Subtle Autofill Status Note */}
        {autoFillSource && selectedNicheMeta && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/10 bg-raised/60 px-3.5 py-2 text-[11px] text-muted">
            <span>
              Field nama produk, harga jual, dan estimasi HPP otomatis mengikuti acuan{" "}
              <strong className="font-medium text-body">{autoFillSource}</strong>. Anda bebas
              mengubah angka sesuai rencana.
            </span>
            {hasManualOverride && (
              <button
                type="button"
                onClick={() => applyNicheAutofill(selectedNicheMeta, true)}
                className="inline-flex shrink-0 items-center gap-1 font-medium text-accent-soft transition-colors hover:text-strong"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Terapkan ulang acuan</span>
              </button>
            )}
          </div>
        )}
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
            onChange={(e) => {
              setBusinessIdea(e.target.value);
              setManualEdits((prev) => ({ ...prev, idea: e.target.value.trim() !== "" }));
            }}
            placeholder={
              selectedNicheMeta
                ? `Contoh: ${selectedNicheMeta.contohProduk.split(",")[0]}`
                : "Contoh: Kandang Kucing Kayu Minimalis"
            }
            className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3.5 text-sm text-strong placeholder:text-muted/55 focus-visible:outline-2 focus-visible:outline-accent-soft"
          />
        </div>

        <fieldset className="lg:col-span-3">
          <legend className="block text-xs font-medium text-body">Target Marketplace</legend>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            {(["shopee", "tokopedia", "keduanya"] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={platform === p}
                onClick={() => setPlatform(p)}
                className={cn(
                  "h-11 rounded-xl border text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                  platform === p
                    ? "border-accent bg-accent text-white"
                    : "border-line/12 bg-raised text-muted hover:bg-raised-hover hover:text-strong",
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="lg:col-span-2">
          <label htmlFor="online-price" className="block text-xs font-medium text-body">
            Harga Jual (Rp)
          </label>
          <input
            id="online-price"
            type="number"
            min={100}
            value={plannedPrice}
            onChange={(e) => {
              setPlannedPrice(e.target.value);
              setManualEdits((prev) => ({ ...prev, price: true }));
            }}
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
            onChange={(e) => {
              setHppPerUnit(e.target.value);
              setManualEdits((prev) => ({ ...prev, hpp: true }));
            }}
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
                : "Perkaya dengan cek harga live SerpAPI (opsional, hemat kuota jika dimatikan)"}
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

      <div className="mt-6 flex flex-col justify-between gap-4 border-t border-line/10 pt-5 sm:flex-row sm:items-center">
        <div className="space-y-1 text-xs text-muted">
          <p>
            Biaya admin acuan:{" "}
            <strong className="font-medium text-strong tabular-nums">
              Shopee {selectedNicheMeta?.feePct.shopee ?? 7.5}% · Tokopedia{" "}
              {selectedNicheMeta?.feePct.tokopedia ?? 6.5}%
            </strong>
          </p>
          {liveMarginPreview && (
            <p className="tabular-nums">
              Estimasi margin bersih awal:{" "}
              <strong
                className={cn(
                  "font-medium",
                  liveMarginPreview.netUnit > 0 ? "text-success" : "text-danger",
                )}
              >
                {formatRupiah(liveMarginPreview.netUnit)}/unit ({liveMarginPreview.netPct}%)
              </strong>{" "}
              <span className="text-faint">
                (setelah admin {liveMarginPreview.feePct}%, iklan &amp; packing)
              </span>
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isAnalyzing}
          aria-busy={isAnalyzing}
          className="mercury-btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto disabled:opacity-65"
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
  );
}
