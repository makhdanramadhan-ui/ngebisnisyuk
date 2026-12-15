"use client";

import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, ExternalLink, Loader2 } from "lucide-react";
import { fetchPermits } from "@/lib/client/api";
import { CATEGORY_META } from "@/lib/client/constants";
import { tx, useLocale } from "@/lib/client/locale";
import type { BusinessCategory } from "@/lib/scoring/types";

type PermitChecklistProps = {
  category: BusinessCategory;
  checkedMap: Record<string, boolean>;
  onToggleItem: (permitKey: string, checked: boolean) => void;
};

export function PermitChecklist({ category, checkedMap, onToggleItem }: PermitChecklistProps) {
  const { locale } = useLocale();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["permits", category],
    queryFn: () => fetchPermits(category),
  });

  const items = data?.items ?? [];
  const completedCount = items.filter((item) => checkedMap[`${category}:${item.nama}`]).length;

  return (
    <section className="mercury-card rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {tx(locale, "Persiapan Legalitas Pra-Buka", "Pre-Opening Legal Preparation")}
            </span>
          </div>
          <h3 className="mt-1 text-lg font-[480] text-strong sm:text-xl">
            {tx(
              locale,
              `Checklist Izin Usaha — ${CATEGORY_META[category].label}`,
              `Business Permit Checklist — ${CATEGORY_META[category].label}`,
            )}
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            {tx(
              locale,
              "Centang izin yang sudah Anda siapkan (tersimpan lokal di browser Anda).",
              "Check the permits you have prepared (saved locally in your browser).",
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {items.length > 0 && (
            <span className="shrink-0 rounded-full bg-accent/20 px-3 py-1 text-xs font-medium tabular-nums text-accent-soft">
              {completedCount}/{items.length} {tx(locale, "siap", "ready")}
            </span>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>
            {tx(locale, "Memuat daftar izin usaha...", "Loading business permit list...")}
          </span>
        </div>
      ) : isError ? (
        <div className="mt-4 rounded-2xl border border-danger/30 bg-danger-strong/20 p-4 text-xs text-danger">
          {tx(
            locale,
            "Gagal memuat checklist izin usaha. Muat ulang halaman untuk mencoba lagi.",
            "Failed to load the business permit checklist. Reload the page to try again.",
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {items.map((item) => {
            const key = `${category}:${item.nama}`;
            const isChecked = Boolean(checkedMap[key]);

            return (
              <div
                key={key}
                className={`rounded-2xl border p-4 transition-colors ${
                  isChecked
                    ? "border-success-strong/30 bg-success-strong/15"
                    : "border-line/12 bg-raised"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    id={key}
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => onToggleItem(key, e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border border-line/12 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={key}
                        className={`cursor-pointer text-sm font-medium ${
                          isChecked ? "text-muted line-through" : "text-strong"
                        }`}
                      >
                        {item.nama}
                      </label>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          item.wajib
                            ? "border border-danger/30 bg-danger-strong/20 text-danger"
                            : "border border-muted bg-raised/10 text-muted"
                        }`}
                      >
                        {item.wajib
                          ? tx(locale, "Wajib", "Required")
                          : tx(locale, "Opsional", "Optional")}
                      </span>
                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-muted">{item.keterangan}</p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                      <span>
                        {tx(locale, "Instansi", "Agency")}: {item.instansi}
                      </span>
                      <span className="tabular-nums">
                        {tx(locale, "Verifikasi", "Verified")}: {item.diverifikasiPada}
                      </span>
                      <a
                        href={item.sumber}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-accent-soft hover:text-strong"
                      >
                        <span>{tx(locale, "Sumber resmi", "Official source")}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
