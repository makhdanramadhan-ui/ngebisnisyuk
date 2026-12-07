"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import {
  analyzeLocation,
  ApiClientError,
  searchGeocode,
  type GeocodeResultItem,
} from "@/lib/client/api";
import {
  ALLOWED_RADII_KM,
  BUSINESS_CATEGORIES,
  CATEGORY_META,
  DEMO_PRESETS,
} from "@/lib/client/constants";
import { cn, formatDateId, getScoreTone } from "@/lib/client/format";
import {
  getReportHistory,
  getServerReportHistory,
  removeReportHistoryItem,
  saveReportHistoryItem,
  subscribeStorage,
  updateReportExtras,
} from "@/lib/client/storage";
import type { BusinessCategory } from "@/lib/scoring/types";

const LocationPickerMap = dynamic(
  () => import("@/components/home/LocationPickerMap").then((mod) => mod.LocationPickerMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center rounded-2xl border border-[#70739338] bg-[#F4F5F9] text-sm text-[#535461] sm:h-[380px]">
        Memuat peta interaktif...
      </div>
    ),
  },
);

const HeroDioramaSlot = dynamic(
  () => import("@/components/three/HeroRadiusDiorama").then((mod) => mod.HeroRadiusDiorama),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[260px] w-full items-center justify-center rounded-3xl border border-[#70739338] bg-[#F4F5F9] text-sm text-[#535461] sm:h-[300px]">
        Menyiapkan pratinjau radius...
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

export function HomeClient() {
  const router = useRouter();

  const [selectedCategory, setSelectedCategory] = useState<BusinessCategory>("kafe");
  const [lat, setLat] = useState<number>(DEMO_PRESETS[0].lat);
  const [lng, setLng] = useState<number>(DEMO_PRESETS[0].lng);
  const [address, setAddress] = useState<string>(DEMO_PRESETS[0].address);
  const [radiusKm, setRadiusKm] = useState<0.5 | 1 | 2>(1);

  // Explicit geocode search (button click or Enter only — never live autocomplete)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodeResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Local history & direct ID opener
  const history = useSyncExternalStore(subscribeStorage, getReportHistory, getServerReportHistory);
  const [lookupReportId, setLookupReportId] = useState("");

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
      setSearchError("Ketik minimal 2 karakter alamat, jalan, atau kecamatan di Indonesia.");
      return;
    }

    setSearchError(null);
    setIsSearching(true);
    try {
      const results = await searchGeocode(trimmed, 5);
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError("Lokasi tidak ditemukan. Coba nama kecamatan atau kota terdekat.");
      }
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Gagal mencari alamat. Coba lagi sebentar.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  function handleSelectCandidate(item: GeocodeResultItem) {
    setLat(Number(item.lat.toFixed(6)));
    setLng(Number(item.lng.toFixed(6)));
    setAddress(item.displayName);
    setSearchResults([]);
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

      router.push(`/laporan/${response.reportId}`);
    } catch (err) {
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

  function handleDeleteHistory(reportId: string) {
    removeReportHistoryItem(reportId);
  }

  function handleOpenById(e: FormEvent) {
    e.preventDefault();
    const trimmed = lookupReportId.trim();
    if (!trimmed) return;
    router.push(`/laporan/${encodeURIComponent(trimmed)}`);
  }

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      {/* Hero Section */}
      <section className="grid grid-cols-1 items-center gap-8 pb-12 lg:grid-cols-12 lg:gap-10 lg:pb-16">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#5266EB1A] px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#5266EB]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Riset Lokasi Pra-Pembukaan UMKM Indonesia</span>
          </div>

          <h1 className="mt-4 text-[clamp(30px,4.2vw,50px)] font-[480] leading-[1.12] tracking-[-0.015em] text-[#1E1E2A]">
            Cek persaingan{" "}
            <span className="font-serif italic font-normal text-[#5266EB]">
              sebelum buka usaha.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-base leading-[1.5] text-[#535461]">
            Pilih jenis usaha dan titik lokasi di peta. Radiusaha menghitung kepadatan kompetitor,
            skor peluang 0–100 secara objektif, simulasi balik modal, strategi AI, hingga checklist
            izin usaha dalam satu laporan.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#535461]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#188554]" aria-hidden="true" />
              Rumus deterministik transparan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#188554]" aria-hidden="true" />
              Simulasi BEP & izin usaha
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#188554]" aria-hidden="true" />
              Gratis, tanpa login
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <HeroDioramaSlot category={selectedCategory} radiusKm={radiusKm} />
        </div>
      </section>

      {/* Main Analysis Flow */}
      <section id="analisis" className="scroll-mt-24 space-y-6">
        {/* Step 1: Business Type Selector */}
        <div className="mercury-card rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#5266EB]">
                Langkah 1 dari 2
              </span>
              <h2 className="mt-1 text-xl font-[480] text-[#1E1E2A] sm:text-2xl">
                Mau buka usaha apa?
              </h2>
            </div>
            <p className="text-sm text-[#535461]">
              Kategori terpilih otomatis menyelaraskan skor, saran AI, dan checklist izin.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BUSINESS_CATEGORIES.map((catId) => {
              const meta = CATEGORY_META[catId];
              const isSelected = selectedCategory === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => setSelectedCategory(catId)}
                  aria-pressed={isSelected}
                  className={cn(
                    "mercury-card-hover flex flex-col items-start rounded-2xl border p-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5266EB] sm:p-4",
                    isSelected
                      ? "border-[#5266EB] bg-[#5266EB1A] text-[#1E1E2A]"
                      : "border-[#70739338] bg-white text-[#272735] hover:border-[#5266EB]/50",
                  )}
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: meta.softBg, color: meta.color }}
                  >
                    <CategoryIcon category={catId} className="h-4 w-4" />
                  </span>
                  <span className="mt-3 text-sm font-medium leading-snug text-[#1E1E2A]">
                    {meta.label}
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-xs text-[#535461]">{meta.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Location, Radius & Optional Plan */}
        <div className="mercury-card rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#5266EB]">
                Langkah 2 dari 2
              </span>
              <h2 className="mt-1 text-xl font-[480] text-[#1E1E2A] sm:text-2xl">
                Pilih lokasi target & radius analisis
              </h2>
            </div>
            <span className="font-mono text-xs text-[#535461] tabular-nums">
              {lat.toFixed(4)}, {lng.toFixed(4)}
            </span>
          </div>

          {/* Search Pill + Presets */}
          <div className="mt-5 space-y-3">
            <form
              onSubmit={handleGeocodeSearch}
              className="mercury-search-pill flex h-12 w-full items-center gap-2 rounded-4xl pl-4 pr-1.5 focus-within:outline-2 focus-within:outline-[#5266EB]"
            >
              <Search className="h-4 w-4 shrink-0 text-[#535461]" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama jalan, kecamatan, atau kota di Indonesia (tekan Enter)..."
                aria-label="Cari alamat di Indonesia"
                className="w-full bg-transparent text-sm text-[#272735] placeholder:text-[#535461] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSearching}
                className="mercury-btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium disabled:opacity-60"
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <span>Cari</span>
                )}
              </button>
            </form>

            {searchError && (
              <p className="text-xs text-[#D03275]" role="alert">
                {searchError}
              </p>
            )}

            {searchResults.length > 0 && (
              <ul className="divide-y divide-[#70739324] overflow-hidden rounded-2xl border border-[#70739338] bg-white shadow-sm">
                {searchResults.map((item) => (
                  <li key={item.placeId}>
                    <button
                      type="button"
                      onClick={() => handleSelectCandidate(item)}
                      className="flex w-full items-start gap-2.5 px-4 py-3 text-left text-sm transition-colors hover:bg-[#F4F5F9]"
                    >
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#5266EB]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-medium text-[#1E1E2A]">{item.displayName}</p>
                        <p className="font-mono text-xs text-[#535461] tabular-nums">
                          {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Demo Presets & Geolocation */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-[#535461]">Coba cepat:</span>
              {DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset.id)}
                  className="mercury-btn-frosted inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#272735]"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#5266EB]" aria-hidden="true" />
                  <span>{preset.city}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={isLocating}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#5266EB1A] px-3 text-xs font-medium text-[#5266EB] transition-colors hover:bg-[#5266EB29] disabled:opacity-60"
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
              <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[#535461]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5266EB]" aria-hidden="true" />
                <span className="truncate">{address}</span>
              </p>
            </div>

            <form
              onSubmit={onAnalyze}
              className="flex flex-col justify-between gap-5 lg:col-span-4"
            >
              <div className="space-y-4">
                {/* Radius Selector */}
                <div>
                  <label className="block text-sm font-medium text-[#1E1E2A]">
                    Radius Analisis
                  </label>
                  <p className="mt-0.5 text-xs text-[#535461]">
                    Jarak jangkauan kompetitor & sumber permintaan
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
                            "h-10 rounded-full border text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5266EB]",
                            active
                              ? "border-[#5266EB] bg-[#5266EB] text-white"
                              : "border-[#70739338] bg-[#FBFCFD] text-[#272735] hover:bg-[#EDEDF3]",
                          )}
                        >
                          {r} km
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Business Plan */}
                <div className="space-y-3 rounded-2xl border border-[#70739324] bg-[#F4F5F9]/70 p-4">
                  <p className="text-xs font-medium uppercase tracking-[0.05em] text-[#535461]">
                    Rencana Usaha (Opsional — untuk AI Advisor)
                  </p>

                  <div>
                    <label htmlFor="modalText" className="block text-xs font-medium text-[#272735]">
                      Perkiraan Modal Awal (Rp)
                    </label>
                    <input
                      id="modalText"
                      type="text"
                      inputMode="numeric"
                      placeholder="Contoh: 15000000"
                      {...register("modalText")}
                      className="mt-1 h-11 w-full rounded-xl border border-[#70739338] bg-white px-3 text-sm tabular-nums text-[#272735] placeholder:text-[#535461]/70 focus-visible:outline-2 focus-visible:outline-[#5266EB]"
                    />
                    {errors.modalText && (
                      <p className="mt-1 text-xs text-[#D03275]">{errors.modalText.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="target" className="block text-xs font-medium text-[#272735]">
                      Target Pembeli Utama
                    </label>
                    <input
                      id="target"
                      type="text"
                      placeholder="Contoh: Mahasiswa & pekerja kantoran"
                      {...register("target")}
                      className="mt-1 h-11 w-full rounded-xl border border-[#70739338] bg-white px-3 text-sm text-[#272735] placeholder:text-[#535461]/70 focus-visible:outline-2 focus-visible:outline-[#5266EB]"
                    />
                    {errors.target && (
                      <p className="mt-1 text-xs text-[#D03275]">{errors.target.message}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {analyzeError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#D0327538] bg-[#FDF2F7] p-3 text-xs text-[#D03275]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{analyzeError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5266EB] disabled:opacity-65"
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
      </section>

      {/* Local History & Direct Report Opener */}
      <section id="riwayat" className="mt-12 scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-[480] text-[#1E1E2A]">Riwayat Analisis</h2>
            <p className="mt-1 text-sm text-[#535461]">
              Tersimpan otomatis di browser Anda tanpa perlu akun atau login.
            </p>
          </div>

          <form onSubmit={handleOpenById} className="flex w-full items-center gap-2 sm:w-auto">
            <input
              type="text"
              value={lookupReportId}
              onChange={(e) => setLookupReportId(e.target.value)}
              placeholder="Buka lewat ID laporan..."
              aria-label="Buka laporan lewat ID"
              className="h-10 w-full rounded-xl border border-[#70739338] bg-white px-3 font-mono text-xs text-[#272735] placeholder:font-sans placeholder:text-[#535461] focus-visible:outline-2 focus-visible:outline-[#5266EB] sm:w-52"
            />
            <button
              type="submit"
              className="mercury-btn-frosted inline-flex h-10 shrink-0 items-center rounded-4xl px-4 text-xs font-medium text-[#272735]"
            >
              Buka
            </button>
          </form>
        </div>

        {history.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#70739338] bg-[#F4F5F9]/60 p-8 text-center text-sm text-[#535461]">
            Belum ada riwayat analisis di perangkat ini. Pilih jenis usaha dan titik lokasi di atas
            untuk membuat laporan pertama Anda.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => {
              const tone = getScoreTone(item.topScore);
              const catMeta = item.category ? CATEGORY_META[item.category] : null;
              return (
                <div
                  key={item.reportId}
                  className="mercury-card mercury-card-hover flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F9] px-2.5 py-1 text-xs font-medium text-[#272735]">
                        {catMeta ? catMeta.label : "Analisis Lokasi"}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums",
                          tone.bg,
                          tone.text,
                          tone.border,
                        )}
                      >
                        {item.topScore !== null ? `Skor ${item.topScore}` : "Belum terkalibrasi"}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm font-medium text-[#1E1E2A]">
                      {item.address}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#535461]">
                      <span className="tabular-nums">Radius {item.radiusKm} km</span>
                      <span>Data: {item.confidenceLevel}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatDateId(item.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#70739324] pt-3">
                    <Link
                      href={`/laporan/${item.reportId}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#5266EB] hover:text-[#4354C8]"
                    >
                      <span>Buka Laporan</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDeleteHistory(item.reportId)}
                      aria-label={`Hapus riwayat ${item.address}`}
                      className="rounded-lg p-1.5 text-[#535461] transition-colors hover:bg-[#FDF2F7] hover:text-[#D03275]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
