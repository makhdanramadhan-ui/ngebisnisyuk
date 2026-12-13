"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Crosshair, Loader2, MapPin, Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CategoryPicker } from "@/components/home/CategoryPicker";
import {
  analyzeLocation,
  ApiClientError,
  searchGeocode,
  type GeocodeResultItem,
} from "@/lib/client/api";
import { ALLOWED_RADII_KM, DEMO_PRESETS } from "@/lib/client/constants";
import { cn } from "@/lib/client/format";
import { saveReportHistoryItem, updateReportExtras } from "@/lib/client/storage";
import type { BusinessCategory } from "@/lib/scoring/types";

const LocationPickerMap = dynamic(
  () => import("@/components/home/LocationPickerMap").then((mod) => mod.LocationPickerMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center rounded-2xl border border-line/12 bg-raised text-sm text-muted sm:h-[380px]">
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

  const [selectedCategory, setSelectedCategory] = useState<BusinessCategory>("kafe");
  const [lat, setLat] = useState<number>(DEMO_PRESETS[0].lat);
  const [lng, setLng] = useState<number>(DEMO_PRESETS[0].lng);
  const [address, setAddress] = useState<string>(DEMO_PRESETS[0].address);
  const [radiusKm, setRadiusKm] = useState<0.5 | 1 | 2>(1);

  // Explicit geocode search (button click or Enter only — never live autocomplete)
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
    formState: { errors },
  } = useForm<OptionalPlanForm>({
    resolver: zodResolver(OptionalPlanSchema),
    defaultValues: {
      modalText: "",
      target: "",
    },
  });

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

  return (
    <div className="space-y-6">
      {/* Step 1 (Offline): Business Category Selector */}
      <div className="mercury-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 font-mono text-xs font-medium text-accent-soft tabular-nums">
              1
            </span>
            <h2 className="text-xl font-[480] text-strong sm:text-2xl">
              Mau buka usaha offline apa?
            </h2>
          </div>
          <p className="text-xs text-muted sm:text-sm">
            Kategori terpilih otomatis menyelaraskan skor, saran AI, dan checklist izin.
          </p>
        </div>

        <CategoryPicker selected={selectedCategory} onSelect={setSelectedCategory} />
      </div>

      {/* Step 2 (Offline): Location, Radius & Optional Plan */}
      <div className="mercury-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 font-mono text-xs font-medium text-accent-soft tabular-nums">
              2
            </span>
            <h2 className="text-xl font-[480] text-strong sm:text-2xl">
              Pilih lokasi target &amp; radius analisis
            </h2>
          </div>
          <span className="rounded-full border border-line/10 bg-raised px-3 py-1 font-mono text-xs text-muted tabular-nums">
            {lat.toFixed(4)}, {lng.toFixed(4)}
          </span>
        </div>

        {/* Search Pill + Presets */}
        <div className="mt-5 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Jenis pencarian lokasi"
              className="inline-flex w-fit rounded-full border border-line/12 bg-raised p-0.5"
            >
              <button
                type="button"
                onClick={() => handleSearchModeChange("city")}
                aria-pressed={searchMode === "city"}
                className={cn(
                  "h-8 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent-soft",
                  searchMode === "city" ? "bg-accent text-white" : "text-muted hover:text-body",
                )}
              >
                Kota
              </button>
              <button
                type="button"
                onClick={() => handleSearchModeChange("address")}
                aria-pressed={searchMode === "address"}
                className={cn(
                  "h-8 rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent-soft",
                  searchMode === "address" ? "bg-accent text-white" : "text-muted hover:text-body",
                )}
              >
                Alamat
              </button>
            </div>
            <p className="text-xs text-muted">
              {searchMode === "city"
                ? "Contoh: Bandung, Surabaya, Makassar. Tekan Enter, lalu pilih hasilnya."
                : "Cari alamat lengkap, lalu pilih hasilnya."}
            </p>
          </div>

          <form
            onSubmit={handleGeocodeSearch}
            className="mercury-search-pill flex h-12 w-full items-center gap-2 rounded-4xl pl-4 pr-1.5 focus-within:outline-2 focus-within:outline-accent"
          >
            <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                searchMode === "city"
                  ? "Cari kota di Indonesia..."
                  : "Cari nama jalan, kecamatan, atau kode pos di Indonesia (tekan Enter)..."
              }
              aria-label={
                searchMode === "city" ? "Cari kota di Indonesia" : "Cari alamat di Indonesia"
              }
              className="w-full bg-transparent text-sm text-body placeholder:text-muted focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="mercury-btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium disabled:opacity-60"
            >
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <span>
                  <span className="hidden sm:inline">
                    {searchMode === "city" ? "Cari kota" : "Cari"}
                  </span>
                  <span className="sm:hidden">Cari</span>
                </span>
              )}
            </button>
          </form>

          {searchError && (
            <p className="text-xs text-danger" role="alert">
              {searchError}
            </p>
          )}

          {searchResults.length > 0 && (
            <div className="space-y-1.5">
              <p className="px-1 text-xs font-medium text-muted">
                {searchMode === "city" ? "Kota ditemukan" : "Alamat ditemukan"}
              </p>
              <ul className="divide-y divide-line/10 overflow-hidden rounded-2xl border border-line/12 bg-raised shadow-sm">
                {searchResults.map((item) => (
                  <li key={item.placeId}>
                    <button
                      type="button"
                      onClick={() => handleSelectCandidate(item)}
                      className="flex w-full items-start gap-2.5 px-4 py-3 text-left text-sm transition-colors hover:bg-raised-hover focus-visible:bg-raised-hover focus-visible:outline-none"
                    >
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-accent-soft"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-medium text-strong">{item.displayName}</p>
                        <p className="font-mono text-xs text-muted tabular-nums">
                          {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Demo Presets & Geolocation */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-muted">Coba cepat:</span>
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
                    "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                    isPresetActive
                      ? "border-accent/60 bg-accent/20 text-strong"
                      : "mercury-btn-frosted text-body",
                  )}
                >
                  <MapPin className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                  <span>{preset.city}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLocating}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent/20 px-3.5 text-xs font-medium text-accent-soft transition-colors hover:bg-accent/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft disabled:opacity-60"
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Lokasi Saya</span>
            </button>
          </div>
        </div>

        {/* Map & Controls Grid */}
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <LocationPickerMap
              lat={lat}
              lng={lng}
              radiusKm={radiusKm}
              onSelectPoint={handleMapClick}
            />
            <p className="mt-2.5 flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-soft" aria-hidden="true" />
              <span className="truncate">{address}</span>
            </p>
          </div>

          <form onSubmit={onAnalyze} className="flex flex-col justify-between gap-5 lg:col-span-4">
            <div className="space-y-4">
              {/* Radius Selector */}
              <fieldset>
                <legend className="block text-sm font-medium text-strong">Radius Analisis</legend>
                <p className="mt-0.5 text-xs text-muted">
                  Jarak jangkauan kompetitor &amp; sumber permintaan
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {ALLOWED_RADII_KM.map((r) => {
                    const active = radiusKm === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRadiusKm(r)}
                        aria-pressed={active}
                        className={cn(
                          "h-11 rounded-full border text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
                          active
                            ? "border-accent bg-accent text-white"
                            : "border-line/12 bg-raised text-body hover:border-line/25 hover:bg-raised-hover",
                        )}
                      >
                        {r} km
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Optional Business Plan */}
              <div className="space-y-3 rounded-2xl border border-line/10 bg-raised/70 p-4">
                <p className="text-xs font-medium text-muted">
                  Rencana Usaha (Opsional, untuk AI Advisor)
                </p>

                <div>
                  <label htmlFor="modalText" className="block text-xs font-medium text-body">
                    Perkiraan Modal Awal (Rp)
                  </label>
                  <input
                    id="modalText"
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 15000000"
                    {...register("modalText")}
                    className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-body placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-accent"
                  />
                  {errors.modalText && (
                    <p className="mt-1 text-xs text-danger">{errors.modalText.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="target" className="block text-xs font-medium text-body">
                    Target Pembeli Utama
                  </label>
                  <input
                    id="target"
                    type="text"
                    placeholder="Contoh: Mahasiswa & pekerja kantoran"
                    {...register("target")}
                    className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm text-body placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-accent"
                  />
                  {errors.target && (
                    <p className="mt-1 text-xs text-danger">{errors.target.message}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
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
                className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft disabled:opacity-65"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Menganalisis Lokasi...</span>
                  </>
                ) : (
                  <>
                    <span>Analisis Lokasi</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
