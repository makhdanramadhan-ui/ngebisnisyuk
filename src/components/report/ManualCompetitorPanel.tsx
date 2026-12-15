"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Crosshair, Loader2, Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  addManualCompetitor,
  ApiClientError,
  deleteManualCompetitor,
  type ManualCompetitorItem,
} from "@/lib/client/api";
import { BUSINESS_CATEGORIES, CATEGORY_META } from "@/lib/client/constants";
import { CategoryOptions } from "@/components/ui/CategoryOptions";
import { tx, useLocale, type Locale } from "@/lib/client/locale";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";

function buildAddCompetitorSchema(locale: Locale) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(
        2,
        tx(locale, "Nama usaha minimal 2 karakter", "Business name must be at least 2 characters"),
      )
      .max(100, tx(locale, "Maksimal 100 karakter", "Maximum 100 characters")),
    category: z.enum(BUSINESS_CATEGORIES as [BusinessCategory, ...BusinessCategory[]]),
    lat: z
      .number()
      .finite()
      .min(-11, tx(locale, "Lintang di luar Indonesia", "Latitude outside Indonesia"))
      .max(6, tx(locale, "Lintang di luar Indonesia", "Latitude outside Indonesia")),
    lng: z
      .number()
      .finite()
      .min(95, tx(locale, "Bujur di luar Indonesia", "Longitude outside Indonesia"))
      .max(141, tx(locale, "Bujur di luar Indonesia", "Longitude outside Indonesia")),
  });
}

type AddCompetitorForm = z.infer<ReturnType<typeof buildAddCompetitorSchema>>;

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
  const { locale } = useLocale();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const formSchema = useMemo(() => buildAddCompetitorSchema(locale), [locale]);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<AddCompetitorForm>({
    resolver: zodResolver(formSchema),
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
        setServerError(
          tx(
            locale,
            "Lokasi di luar wilayah Indonesia. Pilih titik di dalam wilayah Indonesia.",
            "The location is outside Indonesia. Choose a point within Indonesia.",
          ),
        );
      } else {
        setServerError(
          err instanceof Error
            ? err.message
            : tx(
                locale,
                "Gagal menambahkan kompetitor manual.",
                "Failed to add a manual competitor.",
              ),
        );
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
      setServerError(
        err instanceof Error
          ? err.message
          : tx(
              locale,
              "Gagal menghapus kompetitor manual.",
              "Failed to delete the manual competitor.",
            ),
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mercury-card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-medium text-strong">
            {tx(
              locale,
              `Kompetitor Manual (${manualCompetitors.length})`,
              `Manual Competitors (${manualCompetitors.length})`,
            )}
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            {tx(
              locale,
              "Tambahkan warung/kios lokal yang belum tercatat di OpenStreetMap — skor dihitung ulang otomatis.",
              "Add local stalls/kiosks not yet recorded in OpenStreetMap — scores are recalculated automatically.",
            )}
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
              <span>{tx(locale, "Tutup Form", "Close Form")}</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tx(locale, "Tambah Kompetitor", "Add Competitor")}</span>
            </>
          )}
        </button>
      </div>

      {isDrawerOpen && (
        <form
          onSubmit={onSubmit}
          className="mt-4 space-y-3 rounded-2xl border border-line/12 bg-raised/80 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-strong">
              {tx(locale, "Form Tambah Kompetitor Lokal", "Add Local Competitor Form")}
            </p>
            <button
              type="button"
              onClick={() => onTogglePickMode(!pickMode)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                pickMode
                  ? "bg-accent text-white"
                  : "bg-accent/20 text-accent-soft hover:bg-accent/30"
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {pickMode
                  ? tx(locale, "Sedang Memilih di Peta...", "Selecting on the Map...")
                  : tx(locale, "Pilih Titik dari Peta", "Pick a Point on the Map")}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="comp-name" className="block text-xs font-medium text-body">
                {tx(locale, "Nama Usaha", "Business Name")}
              </label>
              <input
                id="comp-name"
                type="text"
                placeholder={tx(
                  locale,
                  "Contoh: Warung Kopi Pak Budi",
                  "Example: Pak Budi Coffee Stall",
                )}
                {...register("name")}
                className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm text-body focus-visible:outline-2 focus-visible:outline-accent"
              />
              {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="comp-category" className="block text-xs font-medium text-body">
                {tx(locale, "Kategori Usaha", "Business Category")}
              </label>
              <select
                id="comp-category"
                {...register("category")}
                className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm text-body focus-visible:outline-2 focus-visible:outline-accent"
              >
                <CategoryOptions />
              </select>
            </div>

            <div>
              <label htmlFor="comp-lat" className="block text-xs font-medium text-body">
                {tx(locale, "Latitude (Lintang)", "Latitude")}
              </label>
              <input
                id="comp-lat"
                type="number"
                step="any"
                {...register("lat", { valueAsNumber: true })}
                className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 font-mono text-xs tabular-nums text-body focus-visible:outline-2 focus-visible:outline-accent"
              />
              {errors.lat && <p className="mt-1 text-xs text-danger">{errors.lat.message}</p>}
            </div>

            <div>
              <label htmlFor="comp-lng" className="block text-xs font-medium text-body">
                {tx(locale, "Longitude (Bujur)", "Longitude")}
              </label>
              <input
                id="comp-lng"
                type="number"
                step="any"
                {...register("lng", { valueAsNumber: true })}
                className="mt-1 h-10 w-full rounded-xl border border-line/12 bg-raised px-3 font-mono text-xs tabular-nums text-body focus-visible:outline-2 focus-visible:outline-accent"
              />
              {errors.lng && <p className="mt-1 text-xs text-danger">{errors.lng.message}</p>}
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-strong/20 p-2.5 text-xs text-danger"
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
                  <span>
                    {tx(locale, "Menyimpan & Hitung Ulang...", "Saving & Recalculating...")}
                  </span>
                </>
              ) : (
                <span>{tx(locale, "Simpan Kompetitor", "Save Competitor")}</span>
              )}
            </button>
          </div>
        </form>
      )}

      {manualCompetitors.length > 0 ? (
        <ul className="mt-4 divide-y divide-line/10 rounded-xl border border-line/10">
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
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-surface"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="truncate font-medium text-strong">{item.name}</span>
                    <span className="shrink-0 rounded-full bg-raised px-2 py-0.5 text-[11px] text-muted">
                      {meta.shortLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-muted tabular-nums">
                    {item.lat.toFixed(5)}, {item.lng.toFixed(5)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleDelete(item.id)}
                  aria-label={tx(locale, `Hapus ${item.name}`, `Delete ${item.name}`)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger-strong/20 hover:text-danger disabled:opacity-50"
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
          <p className="mt-3 text-xs text-muted">
            {tx(
              locale,
              "Belum ada kompetitor manual yang ditambahkan pada laporan ini.",
              "No manual competitors have been added to this report yet.",
            )}
          </p>
        )
      )}
    </div>
  );
}
