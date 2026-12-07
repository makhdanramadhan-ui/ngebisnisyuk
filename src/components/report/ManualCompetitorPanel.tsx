"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Crosshair, Loader2, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  addManualCompetitor,
  ApiClientError,
  deleteManualCompetitor,
  type ManualCompetitorItem,
} from "@/lib/client/api";
import { BUSINESS_CATEGORIES, CATEGORY_META } from "@/lib/client/constants";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";

const AddCompetitorSchema = z.object({
  name: z.string().trim().min(2, "Nama usaha minimal 2 karakter").max(100, "Maksimal 100 karakter"),
  category: z.enum([
    "kuliner",
    "kafe",
    "minimarket",
    "laundry",
    "fotokopi",
    "apotek",
    "barbershop",
    "bengkel",
  ]),
  lat: z
    .number()
    .finite()
    .min(-11, "Lintang di luar Indonesia")
    .max(6, "Lintang di luar Indonesia"),
  lng: z.number().finite().min(95, "Bujur di luar Indonesia").max(141, "Bujur di luar Indonesia"),
});

type AddCompetitorForm = z.infer<typeof AddCompetitorSchema>;

type ManualCompetitorPanelProps = {
  reportId: string;
  defaultCategory: BusinessCategory;
  center: { lat: number; lng: number };
  manualCompetitors: ManualCompetitorItem[];
  pickMode: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  onTogglePickMode: (enabled: boolean) => void;
  onUpdated: (scores: ScoringResult, manualCompetitors: ManualCompetitorItem[]) => void;
};

export function ManualCompetitorPanel({
  reportId,
  defaultCategory,
  center,
  manualCompetitors,
  pickMode,
  pickedCoords,
  onTogglePickMode,
  onUpdated,
}: ManualCompetitorPanelProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<AddCompetitorForm>({
    resolver: zodResolver(AddCompetitorSchema),
    defaultValues: {
      name: "",
      category: defaultCategory,
      lat: Number((center.lat + 0.001).toFixed(6)),
      lng: Number((center.lng + 0.001).toFixed(6)),
    },
  });

  useEffect(() => {
    if (pickedCoords) {
      setValue("lat", pickedCoords.lat, { shouldValidate: true });
      setValue("lng", pickedCoords.lng, { shouldValidate: true });
    }
  }, [pickedCoords, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const res = await addManualCompetitor(reportId, values);
      onUpdated(res.scores, [...manualCompetitors, res.competitor]);
      reset({
        name: "",
        category: values.category,
        lat: Number((center.lat + 0.001).toFixed(6)),
        lng: Number((center.lng + 0.001).toFixed(6)),
      });
      onTogglePickMode(false);
      setIsDrawerOpen(false);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 422) {
        setServerError("Lokasi di luar wilayah Indonesia. Pilih titik di dalam wilayah Indonesia.");
      } else {
        setServerError(err instanceof Error ? err.message : "Gagal menambahkan kompetitor manual.");
      }
    } finally {
      setSubmitting(false);
    }
  });

  async function handleDelete(competitorId: string) {
    setServerError(null);
    setDeletingId(competitorId);
    try {
      const res = await deleteManualCompetitor(reportId, competitorId);
      onUpdated(
        res.scores,
        manualCompetitors.filter((c) => c.id !== competitorId),
      );
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Gagal menghapus kompetitor manual.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mercury-card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-medium text-[#F4F5F9]">
            Kompetitor Manual ({manualCompetitors.length})
          </h3>
          <p className="mt-0.5 text-xs text-[#C3C3CC]">
            Tambahkan warung/kios lokal yang belum tercatat di OpenStreetMap — skor dihitung ulang
            otomatis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsDrawerOpen((prev) => {
              const next = !prev;
              if (!next) onTogglePickMode(false);
              return next;
            });
          }}
          className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-xs font-medium"
        >
          {isDrawerOpen ? (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tutup Form</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Kompetitor</span>
            </>
          )}
        </button>
      </div>

      {isDrawerOpen && (
        <form
          onSubmit={onSubmit}
          className="mt-4 space-y-3 rounded-2xl border border-white/12 bg-[#272735]/80 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#F4F5F9]">Form Tambah Kompetitor Lokal</p>
            <button
              type="button"
              onClick={() => onTogglePickMode(!pickMode)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                pickMode
                  ? "bg-[#1E1E2A] text-white"
                  : "bg-[#5266EB]/20 text-[#9CB4E8] hover:bg-[#5266EB29]"
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{pickMode ? "Sedang Memilih di Peta..." : "Pilih Titik dari Peta"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="comp-name" className="block text-xs font-medium text-[#EDEDF3]">
                Nama Usaha
              </label>
              <input
                id="comp-name"
                type="text"
                placeholder="Contoh: Warung Kopi Pak Budi"
                {...register("name")}
                className="mt-1 h-10 w-full rounded-xl border border-white/12 bg-[#272735] px-3 text-sm text-[#EDEDF3] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
              />
              {errors.name && <p className="mt-1 text-xs text-[#FC92B4]">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="comp-category" className="block text-xs font-medium text-[#EDEDF3]">
                Kategori Usaha
              </label>
              <select
                id="comp-category"
                {...register("category")}
                className="mt-1 h-10 w-full rounded-xl border border-white/12 bg-[#272735] px-3 text-sm text-[#EDEDF3] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="comp-lat" className="block text-xs font-medium text-[#EDEDF3]">
                Latitude (Lintang)
              </label>
              <input
                id="comp-lat"
                type="number"
                step="any"
                {...register("lat", { valueAsNumber: true })}
                className="mt-1 h-10 w-full rounded-xl border border-white/12 bg-[#272735] px-3 font-mono text-xs tabular-nums text-[#EDEDF3] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
              />
              {errors.lat && <p className="mt-1 text-xs text-[#FC92B4]">{errors.lat.message}</p>}
            </div>

            <div>
              <label htmlFor="comp-lng" className="block text-xs font-medium text-[#EDEDF3]">
                Longitude (Bujur)
              </label>
              <input
                id="comp-lng"
                type="number"
                step="any"
                {...register("lng", { valueAsNumber: true })}
                className="mt-1 h-10 w-full rounded-xl border border-white/12 bg-[#272735] px-3 font-mono text-xs tabular-nums text-[#EDEDF3] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
              />
              {errors.lng && <p className="mt-1 text-xs text-[#FC92B4]">{errors.lng.message}</p>}
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FC92B4]/30 bg-[#D03275]/20 p-2.5 text-xs text-[#FC92B4]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="mercury-btn-primary inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-4xl px-5 text-xs font-medium sm:w-auto disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Menyimpan & Hitung Ulang...</span>
                </>
              ) : (
                <span>Simpan Kompetitor</span>
              )}
            </button>
          </div>
        </form>
      )}

      {manualCompetitors.length > 0 ? (
        <ul className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10">
          {manualCompetitors.map((item) => {
            const meta = CATEGORY_META[item.category];
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-[#1E1E2A]"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="truncate font-medium text-[#F4F5F9]">{item.name}</span>
                    <span className="shrink-0 rounded-full bg-[#272735] px-2 py-0.5 text-[11px] text-[#C3C3CC]">
                      {meta.shortLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[#C3C3CC] tabular-nums">
                    {item.lat.toFixed(5)}, {item.lng.toFixed(5)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Hapus ${item.name}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#C3C3CC] transition-colors hover:bg-[#D03275]/20 hover:text-[#FC92B4] disabled:opacity-50"
                >
                  {deletingId === item.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        !isDrawerOpen && (
          <p className="mt-3 text-xs text-[#C3C3CC]">
            Belum ada kompetitor manual yang ditambahkan pada laporan ini.
          </p>
        )
      )}
    </div>
  );
}
