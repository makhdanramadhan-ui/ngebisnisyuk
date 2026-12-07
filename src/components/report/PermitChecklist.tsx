"use client";

import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, ExternalLink, Loader2 } from "lucide-react";
import { fetchPermits } from "@/lib/client/api";
import { BUSINESS_CATEGORIES, CATEGORY_META } from "@/lib/client/constants";
import type { BusinessCategory } from "@/lib/scoring/types";

type PermitChecklistProps = {
  category: BusinessCategory;
  onChangeCategory: (category: BusinessCategory) => void;
  checkedMap: Record<string, boolean>;
  onToggleItem: (permitKey: string, checked: boolean) => void;
};

export function PermitChecklist({
  category,
  onChangeCategory,
  checkedMap,
  onToggleItem,
}: PermitChecklistProps) {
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
          <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.06em] text-[#9CB4E8]">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Persiapan Legalitas Pra-Buka</span>
          </div>
          <h3 className="mt-1 text-lg font-[480] text-[#F4F5F9] sm:text-xl">
            Checklist Izin Usaha — {CATEGORY_META[category].label}
          </h3>
          <p className="mt-0.5 text-xs text-[#C3C3CC]">
            Centang izin yang sudah Anda siapkan (tersimpan lokal di browser Anda).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Pilih kategori izin usaha"
            value={category}
            onChange={(e) => onChangeCategory(e.target.value as BusinessCategory)}
            className="h-9 rounded-xl border border-white/12 bg-[#272735] px-3 text-xs font-medium text-[#EDEDF3] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
          >
            {BUSINESS_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>

          {items.length > 0 && (
            <span className="shrink-0 rounded-full bg-[#5266EB]/20 px-3 py-1 text-xs font-medium tabular-nums text-[#9CB4E8]">
              {completedCount}/{items.length} siap
            </span>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-[#C3C3CC]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Memuat daftar izin usaha...</span>
        </div>
      ) : isError ? (
        <div className="mt-4 rounded-2xl border border-[#FC92B4]/30 bg-[#D03275]/20 p-4 text-xs text-[#FC92B4]">
          Gagal memuat checklist izin usaha. Muat ulang halaman untuk mencoba lagi.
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
                  isChecked ? "border-[#188554]/30 bg-[#188554]/15" : "border-white/12 bg-[#272735]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    id={key}
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => onToggleItem(key, e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border border-white/12 accent-[#5266EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5266EB]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={key}
                        className={`cursor-pointer text-sm font-medium ${
                          isChecked ? "text-[#C3C3CC] line-through" : "text-[#F4F5F9]"
                        }`}
                      >
                        {item.nama}
                      </label>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          item.wajib
                            ? "border border-[#FC92B4]/30 bg-[#D03275]/20 text-[#FC92B4]"
                            : "border border-[#C3C3CC] bg-[#272735]/10 text-[#C3C3CC]"
                        }`}
                      >
                        {item.wajib ? "Wajib" : "Opsional"}
                      </span>
                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-[#C3C3CC]">{item.keterangan}</p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#C3C3CC]">
                      <span>Instansi: {item.instansi}</span>
                      <span className="tabular-nums">Verifikasi: {item.diverifikasiPada}</span>
                      <a
                        href={item.sumber}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#9CB4E8] hover:text-white"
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
      )}
    </section>
  );
}
