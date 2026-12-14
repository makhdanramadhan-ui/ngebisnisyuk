"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Crosshair, Loader2, MapPin, Search, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { CategoryPicker } from "@/components/home/CategoryPicker";
import { OnboardingBanner } from "@/components/planning/OnboardingBanner";
import {
  PLANNER_SEARCH_EVENT,
  type PlannerSearchSelectEvent,
} from "@/components/planning/PlannerSearchDialog";
import { PlanningPanel } from "@/components/planning/PlanningWorkspace";
import {
  analyzeLocation,
  ApiClientError,
  searchGeocode,
  type GeocodeResultItem,
} from "@/lib/client/api";
import { ALLOWED_RADII_KM, CATEGORY_META, DEMO_PRESETS } from "@/lib/client/constants";
import {
  clearDraft,
  loadDraft,
  saveDraft,
  setDraftStatus,
  type OfflineDraft,
} from "@/lib/client/drafts";
import { cn } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { saveReportHistoryItem, updateReportExtras } from "@/lib/client/storage";
import type { BusinessCategory } from "@/lib/scoring/types";

const LocationPickerMap = dynamic(
  () => import("@/components/home/LocationPickerMap").then((mod) => mod.LocationPickerMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] w-full items-center justify-center rounded-[18px] border border-line/12 bg-surface/40 text-sm text-muted sm:h-[380px]">
        Memuat peta interaktif...
      </div>
    ),
  },
);

const OptionalPlanSchema = z.object({
  modalText: z
    .string()
    .trim()
    .refine(
      (val) =>
        val === "" ||
        (!Number.isNaN(Number(val.replace(/[^\d]/g, ""))) &&
          Number(val.replace(/[^\d]/g, "")) >= 0),
      "Masukkan angka modal yang valid",
    ),
  target: z.string().trim().max(100, "Maksimal 100 karakter"),
});

type OptionalPlanForm = z.infer<typeof OptionalPlanSchema>;

export function OfflinePlanner() {
  const router = useRouter();
  const { locale } = useLocale();
  const draftHydratedRef = useRef(false);

  const [initialDraft] = useState<OfflineDraft | null>(() => loadDraft<OfflineDraft>("offline"));

  const [selectedCategory, setSelectedCategory] = useState<BusinessCategory>(() =>
    initialDraft?.category && initialDraft.category in CATEGORY_META
      ? initialDraft.category
      : "kafe",
  );
  const [lat, setLat] = useState<number>(() =>
    typeof initialDraft?.lat === "number" ? initialDraft.lat : DEMO_PRESETS[0].lat,
  );
  const [lng, setLng] = useState<number>(() =>
    typeof initialDraft?.lng === "number" ? initialDraft.lng : DEMO_PRESETS[0].lng,
  );
  const [address, setAddress] = useState<string>(() =>
    typeof initialDraft?.address === "string" && initialDraft.address
      ? initialDraft.address
      : DEMO_PRESETS[0].address,
  );
  const [radiusKm, setRadiusKm] = useState<0.5 | 1 | 2>(() =>
    initialDraft?.radiusKm === 0.5 ||
    initialDraft?.radiusKm === 1 ||
    initialDraft?.radiusKm === 2
      ? initialDraft.radiusKm
      : 1,
  );

  // Explicit geocode search: button click or Enter only, never live autocomplete.
  const [searchMode, setSearchMode] = useState<"city" | "address">("city");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodeResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<OptionalPlanForm>({
    resolver: zodResolver(OptionalPlanSchema),
    defaultValues: {
      modalText: initialDraft?.modalText ?? "",
      target: initialDraft?.target ?? "",
    },
  });

  const modalText = useWatch({ control, name: "modalText" });
  const targetText = useWatch({ control, name: "target" });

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
      saveDraft<OfflineDraft>("offline", {
        category: selectedCategory,
        lat,
        lng,
        address,
        radiusKm,
        modalText: modalText ?? "",
        target: targetText ?? "",
        savedAt: new Date().toISOString(),
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [selectedCategory, lat, lng, address, radiusKm, modalText, targetText]);

  useEffect(() => {
    function handleSearchEvent(event: Event) {
      const detail = (event as CustomEvent<PlannerSearchSelectEvent>).detail;
      if (!detail) return;
      if (detail.type === "category") {
        setSelectedCategory(detail.category);
      } else if (detail.type === "preset") {
        setLat(detail.lat);
        setLng(detail.lng);
        setAddress(detail.address);
        setSearchResults([]);
        setAnalyzeError(null);
      } else if (detail.type === "reset-draft") {
        clearDraft("offline");
        setSelectedCategory("kafe");
        setLat(DEMO_PRESETS[0].lat);
        setLng(DEMO_PRESETS[0].lng);
        setAddress(DEMO_PRESETS[0].address);
        setRadiusKm(1);
        reset({ modalText: "", target: "" });
      }
    }
    window.addEventListener(PLANNER_SEARCH_EVENT, handleSearchEvent);
    return () => window.removeEventListener(PLANNER_SEARCH_EVENT, handleSearchEvent);
  }, [reset]);

  async function handleGeocodeSearch(e?: FormEvent) {
    e?.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchError(
        searchMode === "city"
          ? "Ketik minimal 2 karakter nama kota di Indonesia."
          : "Ketik minimal 2 karakter alamat, jalan, atau kecamatan di Indonesia.",
      );
      return;
    }

    setSearchError(null);
    setIsSearching(true);
    try {
      const query =
        searchMode === "city" && !/\bindonesia\b/i.test(trimmed)
          ? `${trimmed}, Indonesia`
          : trimmed;
      const results = await searchGeocode(query, 6);
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError(
          searchMode === "city"
            ? "Kota tidak ditemukan. Coba nama kota lain atau tulis nama kecamatan."
            : "Lokasi tidak ditemukan. Coba nama kecamatan atau kota terdekat.",
        );
      }
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Gagal mencari alamat. Coba lagi sebentar.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  function handleSearchModeChange(nextMode: "city" | "address") {
    setSearchMode(nextMode);
    setSearchResults([]);
    setSearchError(null);
  }

  function handleSelectCandidate(item: GeocodeResultItem) {
    setLat(Number(item.lat.toFixed(6)));
    setLng(Number(item.lng.toFixed(6)));
    setAddress(item.displayName);
    setSearchResults([]);
    setSearchError(null);
    setAnalyzeError(null);
  }

  function handleUseMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setAnalyzeError("Browser Anda tidak mendukung geolokasi perangkat.");
      return;
    }
    setIsLocating(true);
    setAnalyzeError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setLat(nextLat);
        setLng(nextLng);
        setAddress(`Lokasi Perangkat (${nextLat.toFixed(4)}, ${nextLng.toFixed(4)})`);
        setIsLocating(false);
      },
      () => {
        setAnalyzeError(
          "Izin lokasi ditolak atau tidak tersedia. Silakan pilih titik langsung di peta.",
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function handleApplyPreset(presetId: string) {
    const preset = DEMO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setLat(preset.lat);
    setLng(preset.lng);
    setAddress(preset.address);
    setRadiusKm(preset.radiusKm);
    setSearchResults([]);
    setAnalyzeError(null);
  }

  function handleMapClick(nextLat: number, nextLng: number) {
    setLat(nextLat);
    setLng(nextLng);
    setAddress(`Titik Peta (${nextLat.toFixed(4)}, ${nextLng.toFixed(4)})`);
    setAnalyzeError(null);
  }

  const onAnalyze = handleSubmit(async (formValues) => {
    setAnalyzeError(null);
    setIsAnalyzing(true);
    try {
      const cleanedModal = formValues.modalText.replace(/[^\d]/g, "");
      const modalNumber = cleanedModal ? Number(cleanedModal) : undefined;

      const response = await analyzeLocation({
        lat,
        lng,
        radiusKm,
        address: address.trim() || undefined,
        businessPlan: {
          jenis: selectedCategory,
          ...(modalNumber !== undefined && !Number.isNaN(modalNumber)
            ? { modal: modalNumber }
            : {}),
          ...(formValues.target.trim() ? { target: formValues.target.trim() } : {}),
        },
      });

      const targetScoreEntry = response.scores.categories.find(
        (c) => c.category === selectedCategory,
      );

      saveReportHistoryItem({
        reportId: response.reportId,
        address: address.trim() || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        lat,
        lng,
        radiusKm,
        category: selectedCategory,
        topScore: targetScoreEntry?.score ?? null,
        confidenceLevel: response.scores.confidence.level,
        dataSource: response.dataSource,
        snapshotName: response.snapshotName,
        createdAt: new Date().toISOString(),
      });

      updateReportExtras(response.reportId, {
        dataSource: response.dataSource,
        snapshotName: response.snapshotName,
      });

      clearDraft("offline");
      router.push(`/dashboard?plan=offline:${response.reportId}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push("/masuk?next=/planning/offline");
        return;
      }
      if (err instanceof ApiClientError && err.status === 422) {
        setAnalyzeError(
          "Lokasi di luar wilayah Indonesia. Pilih titik di dalam wilayah Indonesia (lintang -11 s.d. 6, bujur 95 s.d. 141).",
        );
      } else {
        setAnalyzeError(
          err instanceof Error ? err.message : "Terjadi kesalahan saat menganalisis lokasi.",
        );
      }
      setIsAnalyzing(false);
    }
  });

  const selectedCategoryMeta = CATEGORY_META[selectedCategory];
  const walkingMinutes = Math.max(4, Math.round(radiusKm * 13));
  const radiusProgress = ((radiusKm - 0.5) / 1.5) * 100;

  return (
    <div>
      <OnboardingBanner
        surface="offline"
        titleId="Panduan cepat Mode Offline"
        titleEn="Quick guide for Offline Mode"
        stepsId={[
          "Pilih kategori usaha yang ingin dibuka",
          "Cari kota/alamat atau klik titik langsung di peta & atur radius",
          "Isi modal opsional lalu klik Analisis Lokasi (Ctrl+K untuk cari cepat)",
        ]}
        stepsEn={[
          "Pick the business category you want to open",
          "Search a city/address or click the map & choose your radius",
          "Add optional capital info and click Analyze Location (Ctrl+K for quick search)",
        ]}
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
      <PlanningPanel className="min-w-0 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium tracking-[-0.01em] text-strong sm:text-xl">
              {tx(locale, "Tentukan area jangkauan", "Set coverage area")}
            </h2>
            <p className="mt-1 max-w-[52ch] text-xs leading-relaxed text-muted">
              {tx(
                locale,
                "Pilih kategori, atur radius, lalu baca peluang di sekitar titik usaha.",
                "Select a category, adjust the radius, and inspect opportunities around your spot.",
              )}
            </p>
          </div>
        </div>

        <CategoryPicker selected={selectedCategory} onSelect={setSelectedCategory} />

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
            Coba cepat
          </span>
          {DEMO_PRESETS.map((preset) => {
            const isPresetActive =
              Math.abs(lat - preset.lat) < 0.0002 && Math.abs(lng - preset.lng) < 0.0002;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.id)}
                aria-pressed={isPresetActive}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                  isPresetActive
                    ? "border-accent/50 bg-accent/15 text-strong"
                    : "border-line/10 bg-line/[0.03] text-muted hover:border-line/20 hover:text-strong",
                )}
              >
                <MapPin className="h-3 w-3 text-accent-soft" aria-hidden="true" />
                <span>{preset.city}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLocating}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-accent/25 bg-accent/10 px-2.5 text-[11px] font-medium text-accent-soft transition-colors hover:bg-accent/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <Crosshair className="h-3 w-3" aria-hidden="true" />
            )}
            <span>Lokasi saya</span>
          </button>
        </div>

        <div className="relative mt-3">
          <LocationPickerMap
            lat={lat}
            lng={lng}
            radiusKm={radiusKm}
            onSelectPoint={handleMapClick}
            className="planning-map h-[380px] sm:h-[430px]"
            hideHint
          />

          <div className="absolute inset-x-2 top-2 z-[500] sm:inset-x-3 sm:top-3">
            <div className="rounded-[18px] border border-line/10 bg-surface/90 p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.22)] backdrop-blur-2xl">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div
                  role="group"
                  aria-label="Jenis pencarian lokasi"
                  className="inline-flex w-fit shrink-0 rounded-full border border-line/10 bg-line/[0.04] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => handleSearchModeChange("city")}
                    aria-pressed={searchMode === "city"}
                    className={cn(
                      "h-7 rounded-full px-2.5 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent-soft",
                      searchMode === "city"
                        ? "bg-accent text-white"
                        : "text-muted hover:text-strong",
                    )}
                  >
                    Kota
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSearchModeChange("address")}
                    aria-pressed={searchMode === "address"}
                    className={cn(
                      "h-7 rounded-full px-2.5 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent-soft",
                      searchMode === "address"
                        ? "bg-accent text-white"
                        : "text-muted hover:text-strong",
                    )}
                  >
                    Alamat
                  </button>
                </div>

                <form
                  onSubmit={handleGeocodeSearch}
                  className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-line/10 bg-line/[0.04] pl-3 pr-1 focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/15"
                >
                  <Search className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setSearchResults([]);
                        setSearchError(null);
                      }
                    }}
                    placeholder={
                      searchMode === "city"
                        ? "Cari kota manual..."
                        : "Cari jalan, kecamatan, atau kode pos..."
                    }
                    aria-label={
                      searchMode === "city" ? "Cari kota di Indonesia" : "Cari alamat di Indonesia"
                    }
                    className="min-w-0 flex-1 bg-transparent text-xs text-body placeholder:text-muted/70 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Hapus pencarian lokasi"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchResults([]);
                        setSearchError(null);
                      }}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-line/10 hover:text-strong"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="mercury-btn-primary inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium disabled:opacity-60"
                  >
                    {isSearching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <span>Cari</span>
                    )}
                  </button>
                </form>
              </div>

              {searchError && (
                <p className="px-2 pb-1 pt-2 text-[11px] text-danger" role="alert">
                  {searchError}
                </p>
              )}

              {searchResults.length > 0 && (
                <div className="mt-2 overflow-hidden rounded-xl border border-line/10 bg-surface/95">
                  <div className="flex items-center justify-between px-3 py-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                    <span>{searchMode === "city" ? "Kota ditemukan" : "Alamat ditemukan"}</span>
                    <span className="tabular-nums">{searchResults.length}</span>
                  </div>
                  <ul className="max-h-56 divide-y divide-line/10 overflow-y-auto">
                    {searchResults.map((item) => (
                      <li key={item.placeId}>
                        <button
                          type="button"
                          onClick={() => handleSelectCandidate(item)}
                          className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-line/[0.05] focus-visible:bg-line/[0.05] focus-visible:outline-none"
                        >
                          <MapPin
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-soft"
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-medium text-strong">
                              {item.displayName}
                            </span>
                            <span className="mt-0.5 block font-mono text-[10px] text-muted tabular-nums">
                              {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-1.5">
            <span className="rounded-full border border-line/10 bg-surface/80 px-2.5 py-1 text-[10px] font-medium text-strong backdrop-blur-xl">
              {radiusKm.toFixed(1).replace(".", ",")} km
            </span>
            <span className="rounded-full border border-line/10 bg-surface/80 px-2.5 py-1 text-[10px] font-medium text-strong backdrop-blur-xl">
              {selectedCategoryMeta.shortLabel}
            </span>
          </div>
        </div>
      </PlanningPanel>

      <form onSubmit={onAnalyze} className="flex min-w-0 flex-col gap-3">
        <PlanningPanel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-medium text-strong">Ringkasan awal</h3>
              <p className="mt-0.5 text-[11px] text-muted">
                Berdasarkan kategori {selectedCategoryMeta.label}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-success/15 bg-success/10 px-2.5 py-1 text-[10px] font-medium text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
              Siap analisis
            </span>
          </div>

          <dl className="mt-3 divide-y divide-line/10 border-t border-line/10">
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-[11px] text-muted">Kategori</dt>
              <dd className="max-w-[58%] truncate text-right text-xs font-medium text-strong">
                {selectedCategoryMeta.label}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-[11px] text-muted">Radius</dt>
              <dd className="font-mono text-xs font-medium text-strong tabular-nums">
                {radiusKm.toFixed(1).replace(".", ",")} km
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-[11px] text-muted">Titik</dt>
              <dd className="font-mono text-xs font-medium text-strong tabular-nums">
                {lat.toFixed(4)}, {lng.toFixed(4)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-[11px] text-muted">Alamat</dt>
              <dd className="max-w-[58%] truncate text-right text-xs font-medium text-strong">
                {address}
              </dd>
            </div>
          </dl>
        </PlanningPanel>

        <PlanningPanel className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-medium text-strong">Atur radius</h3>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-2">
            <p className="text-2xl font-medium tracking-[-0.03em] text-strong tabular-nums">
              {radiusKm.toFixed(1).replace(".", ",")} km
            </p>
            <p className="text-xs text-muted">&plusmn; {walkingMinutes} menit berjalan kaki</p>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {ALLOWED_RADII_KM.map((r) => {
              const active = radiusKm === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  aria-pressed={active}
                  className={cn(
                    "h-8 rounded-full border text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-line/10 bg-line/[0.03] text-muted hover:border-line/20 hover:text-strong",
                  )}
                >
                  {r} km
                </button>
              );
            })}
          </div>

          <div className="relative mt-3 flex h-5 items-center">
            <div className="relative h-1.5 w-full rounded-full bg-line/10">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-accent transition-[width] duration-150"
                style={{ width: `${radiusProgress}%` }}
              />
              <span
                className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow-sm transition-[left] duration-150"
                style={{ left: `${radiusProgress}%` }}
                aria-hidden="true"
              />
            </div>
            <input
              type="range"
              min={0}
              max={ALLOWED_RADII_KM.length - 1}
              step={1}
              value={ALLOWED_RADII_KM.indexOf(radiusKm)}
              onChange={(e) => {
                const next = ALLOWED_RADII_KM[Number(e.target.value)];
                if (next) setRadiusKm(next);
              }}
              aria-label="Geser radius analisis"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted">
            <span>0,5 km</span>
            <span>2 km</span>
          </div>
        </PlanningPanel>

        <PlanningPanel className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-medium text-strong">Detail target</h3>
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
              Opsional
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="modalText"
                className="block text-[9px] font-medium uppercase tracking-[0.12em] text-muted"
              >
                Modal awal
              </label>
              <div className="relative mt-1">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-muted">
                  Rp
                </span>
                <input
                  id="modalText"
                  type="text"
                  inputMode="numeric"
                  placeholder="15.000.000"
                  {...register("modalText")}
                  className="h-9 w-full rounded-xl border border-line/10 bg-line/[0.04] pl-8 pr-2.5 text-xs tabular-nums text-strong placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-accent-soft"
                />
              </div>
              {errors.modalText && (
                <p className="mt-1 text-[10px] text-danger">{errors.modalText.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="target"
                className="block text-[9px] font-medium uppercase tracking-[0.12em] text-muted"
              >
                Target pembeli
              </label>
              <input
                id="target"
                type="text"
                placeholder="Mahasiswa & pekerja"
                {...register("target")}
                className="mt-1 h-9 w-full rounded-xl border border-line/10 bg-line/[0.04] px-2.5 text-xs text-strong placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-accent-soft"
              />
              {errors.target && (
                <p className="mt-1 text-[10px] text-danger">{errors.target.message}</p>
              )}
            </div>

            <p className="col-span-2 text-[9px] leading-snug text-muted">
              Dipakai AI advisor untuk menilai kesesuaian strategi dengan modal dan target pasar.
            </p>
          </div>
        </PlanningPanel>

        <div className="space-y-2.5">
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
                <span>{tx(locale, "Menganalisis lokasi...", "Analyzing location...")}</span>
              </>
            ) : (
              <>
                <span>{tx(locale, "Mulai Analisis", "Start Analysis")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
          <p className="text-center text-[10px] text-muted">
            {tx(locale, "Ringkasan disimpan otomatis sebagai draft", "Summary auto-saved as draft")}
          </p>
        </div>
      </form>
      </div>
    </div>
  );
}
