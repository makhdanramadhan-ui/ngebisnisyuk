"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, AlertTriangle, Calculator, Loader2, TrendingUp } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { runBreakEvenSimulation } from "@/lib/client/api";
import { cn, formatNumber, formatRupiah } from "@/lib/client/format";
import type { BreakEvenInput, BreakEvenResult } from "@/lib/finance/breakEven";

const SimulatorFormSchema = z.object({
  modalAwal: z.number({ message: "Masukkan angka modal awal" }).positive("Harus lebih dari 0"),
  hargaJual: z.number({ message: "Masukkan harga jual" }).positive("Harus lebih dari 0"),
  hppPerUnit: z.number({ message: "Masukkan HPP per unit" }).min(0, "Tidak boleh negatif"),
  biayaBulanan: z.number({ message: "Masukkan biaya tetap bulanan" }).min(0, "Tidak boleh negatif"),
  penjualanPerHari: z
    .number({ message: "Wajib diisi sesuai perkiraan Anda" })
    .min(0, "Tidak boleh negatif"),
  hariBukaPerBulan: z
    .number({ message: "Masukkan hari buka" })
    .int("Harus bilangan bulat")
    .min(1, "Minimal 1 hari")
    .max(31, "Maksimal 31 hari"),
});

type SimulatorFormValues = z.infer<typeof SimulatorFormSchema>;

type BreakEvenSimulatorProps = {
  initialInput?: BreakEvenInput;
  initialResult?: BreakEvenResult;
  defaultModal?: number;
  onSimulated: (input: BreakEvenInput, result: BreakEvenResult) => void;
};

export function BreakEvenSimulator({
  initialInput,
  initialResult,
  defaultModal,
  onSimulated,
}: BreakEvenSimulatorProps) {
  const [result, setResult] = useState<BreakEvenResult | null>(initialResult ?? null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SimulatorFormValues>({
    resolver: zodResolver(SimulatorFormSchema),
    defaultValues: {
      modalAwal: initialInput?.modalAwal ?? defaultModal ?? undefined,
      hargaJual: initialInput?.hargaJual ?? undefined,
      hppPerUnit: initialInput?.hppPerUnit ?? undefined,
      biayaBulanan: initialInput?.biayaBulanan ?? undefined,
      penjualanPerHari: initialInput?.penjualanPerHari ?? undefined,
      hariBukaPerBulan: initialInput?.hariBukaPerBulan ?? 26,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setApiError(null);
    setIsCalculating(true);
    try {
      const simResult = await runBreakEvenSimulation(values);
      setResult(simResult);
      onSimulated(values, simResult);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Gagal menghitung simulasi balik modal.");
    } finally {
      setIsCalculating(false);
    }
  });

  const statusConfig = result
    ? result.status === "untung"
      ? {
          label: "Untung",
          bg: "bg-[#ECFDF3]",
          text: "text-[#188554]",
          border: "border-[#188554]/25",
        }
      : result.status === "impas"
        ? {
            label: "Impas",
            bg: "bg-[#FFF6ED]",
            text: "text-[#C45000]",
            border: "border-[#C45000]/25",
          }
        : {
            label: "Rugi",
            bg: "bg-[#FDF2F7]",
            text: "text-[#D03275]",
            border: "border-[#D03275]/25",
          }
    : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Input Form */}
      <form onSubmit={onSubmit} className="mercury-card rounded-3xl p-5 sm:p-6 lg:col-span-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.06em] text-[#5266EB]">
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Simulasi Keuangan Deterministik</span>
        </div>
        <h3 className="mt-1 text-lg font-[480] text-[#1E1E2A] sm:text-xl">
          Simulasi Modal & Balik Modal (BEP)
        </h3>
        <p className="mt-1 text-xs text-[#535461]">
          Seluruh angka penjualan harian diisi langsung oleh Anda — sistem tidak pernah mengarang
          estimasi omzet.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="modalAwal" className="block text-xs font-medium text-[#272735]">
              Modal Awal (Rp)
            </label>
            <input
              id="modalAwal"
              type="number"
              min={1}
              placeholder="15000000"
              {...register("modalAwal", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-[#70739338] bg-[#FBFCFD] px-3 text-sm tabular-nums text-[#272735] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
            />
            {errors.modalAwal && (
              <p className="mt-1 text-xs text-[#D03275]">{errors.modalAwal.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="biayaBulanan" className="block text-xs font-medium text-[#272735]">
              Biaya Tetap Bulanan (Rp)
            </label>
            <input
              id="biayaBulanan"
              type="number"
              min={0}
              placeholder="3000000"
              {...register("biayaBulanan", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-[#70739338] bg-[#FBFCFD] px-3 text-sm tabular-nums text-[#272735] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
            />
            <p className="mt-0.5 text-[11px] text-[#535461]">Sewa, listrik, gaji, internet</p>
            {errors.biayaBulanan && (
              <p className="mt-1 text-xs text-[#D03275]">{errors.biayaBulanan.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="hargaJual" className="block text-xs font-medium text-[#272735]">
              Harga Jual per Unit (Rp)
            </label>
            <input
              id="hargaJual"
              type="number"
              min={1}
              placeholder="20000"
              {...register("hargaJual", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-[#70739338] bg-[#FBFCFD] px-3 text-sm tabular-nums text-[#272735] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
            />
            {errors.hargaJual && (
              <p className="mt-1 text-xs text-[#D03275]">{errors.hargaJual.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="hppPerUnit" className="block text-xs font-medium text-[#272735]">
              HPP / Biaya Bahan per Unit (Rp)
            </label>
            <input
              id="hppPerUnit"
              type="number"
              min={0}
              placeholder="8000"
              {...register("hppPerUnit", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-[#70739338] bg-[#FBFCFD] px-3 text-sm tabular-nums text-[#272735] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
            />
            {errors.hppPerUnit && (
              <p className="mt-1 text-xs text-[#D03275]">{errors.hppPerUnit.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="penjualanPerHari" className="block text-xs font-medium text-[#272735]">
              Target Penjualan per Hari (Unit)
            </label>
            <input
              id="penjualanPerHari"
              type="number"
              min={0}
              placeholder="25"
              {...register("penjualanPerHari", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-[#70739338] bg-[#FBFCFD] px-3 text-sm tabular-nums text-[#272735] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
            />
            <p className="mt-0.5 text-[11px] text-[#535461]">Asumsi pribadi Anda (unit/hari)</p>
            {errors.penjualanPerHari && (
              <p className="mt-1 text-xs text-[#D03275]">{errors.penjualanPerHari.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="hariBukaPerBulan" className="block text-xs font-medium text-[#272735]">
              Hari Buka per Bulan
            </label>
            <input
              id="hariBukaPerBulan"
              type="number"
              min={1}
              max={31}
              {...register("hariBukaPerBulan", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-[#70739338] bg-[#FBFCFD] px-3 text-sm tabular-nums text-[#272735] focus-visible:outline-2 focus-visible:outline-[#5266EB]"
            />
            <p className="mt-0.5 text-[11px] text-[#535461]">Default 26 hari (1–31)</p>
            {errors.hariBukaPerBulan && (
              <p className="mt-1 text-xs text-[#D03275]">{errors.hariBukaPerBulan.message}</p>
            )}
          </div>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#D0327538] bg-[#FDF2F7] p-3 text-xs text-[#D03275]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{apiError}</span>
          </div>
        )}

        <div className="mt-5">
          <button
            type="submit"
            disabled={isCalculating}
            className="mercury-btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium sm:w-auto disabled:opacity-65"
          >
            {isCalculating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menghitung...</span>
              </>
            ) : (
              <>
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                <span>Hitung Simulasi BEP</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Output Panel */}
      <div className="mercury-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-6">
        {!result ? (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5266EB1A] text-[#5266EB]">
              <Calculator className="h-6 w-6" aria-hidden="true" />
            </span>
            <h4 className="mt-4 text-base font-medium text-[#1E1E2A]">Belum ada hasil simulasi</h4>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#535461]">
              Isi modal awal, harga jual, HPP, biaya bulanan, dan target penjualan harian Anda di
              samping untuk melihat omzet, laba bersih, titik impas, dan estimasi balik modal.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.05em] text-[#535461]">
                  Hasil Proyeksi Bulanan
                </p>
                <h4 className="mt-0.5 text-lg font-[480] text-[#1E1E2A]">Ringkasan Kelayakan</h4>
              </div>

              {statusConfig && (
                <span
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium",
                    statusConfig.bg,
                    statusConfig.text,
                    statusConfig.border,
                  )}
                >
                  Status: {statusConfig.label}
                </span>
              )}
            </div>

            {/* Warnings for null unitImpas / null bepBulan */}
            {result.unitImpasPerBulan === null && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#D0327538] bg-[#FDF2F7] p-3.5 text-xs text-[#D03275]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">Margin kotor per unit ≤ Rp 0</p>
                  <p className="mt-0.5">
                    Harga jual lebih kecil atau sama dengan HPP per unit. Naikkan harga jual atau
                    tekan HPP agar usaha bisa mencapai titik impas.
                  </p>
                </div>
              </div>
            )}

            {result.bepBulan === null && result.unitImpasPerBulan !== null && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#C4500033] bg-[#FFF6ED] p-3.5 text-xs text-[#C45000]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">Belum balik modal dengan asumsi saat ini</p>
                  <p className="mt-0.5">
                    Laba bersih bulanan masih ≤ Rp 0. Anda perlu menjual minimal{" "}
                    <strong className="tabular-nums">
                      {formatNumber(result.unitImpasPerBulan, 0)} unit/bulan
                    </strong>{" "}
                    untuk menutup biaya tetap bulanan.
                  </p>
                </div>
              </div>
            )}

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#70739324] bg-[#FBFCFD] p-4">
                <p className="text-xs text-[#535461]">Estimasi Balik Modal (BEP)</p>
                <p className="mt-1 text-2xl font-[480] tabular-nums text-[#1E1E2A]">
                  {result.bepBulan !== null ? `${formatNumber(result.bepBulan, 1)} bulan` : "—"}
                </p>
                <p className="mt-0.5 text-[11px] text-[#535461]">
                  {result.bepBulan !== null
                    ? "Dari modal awal ÷ laba bersih bulanan"
                    : "Perlu laba bersih positif"}
                </p>
              </div>

              <div className="rounded-2xl border border-[#70739324] bg-[#FBFCFD] p-4">
                <p className="text-xs text-[#535461]">Laba Bersih Bulanan</p>
                <p
                  className={cn(
                    "mt-1 text-2xl font-[480] tabular-nums",
                    result.labaBersihBulanan > 0
                      ? "text-[#188554]"
                      : result.labaBersihBulanan === 0
                        ? "text-[#C45000]"
                        : "text-[#D03275]",
                  )}
                >
                  {formatRupiah(result.labaBersihBulanan)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#535461] tabular-nums">
                  Laba kotor/unit: {formatRupiah(result.labaKotorPerUnit)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#70739324] bg-[#FBFCFD] p-4">
                <p className="text-xs text-[#535461]">Omzet Bulanan</p>
                <p className="mt-1 text-xl font-[480] tabular-nums text-[#1E1E2A]">
                  {formatRupiah(result.omzetBulanan)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#535461] tabular-nums">
                  Total {formatNumber(result.unitPerBulan, 0)} unit / bulan
                </p>
              </div>

              <div className="rounded-2xl border border-[#70739324] bg-[#FBFCFD] p-4">
                <p className="text-xs text-[#535461]">Titik Impas (Unit / Bulan)</p>
                <p className="mt-1 text-xl font-[480] tabular-nums text-[#1E1E2A]">
                  {result.unitImpasPerBulan !== null
                    ? `${formatNumber(result.unitImpasPerBulan, 0)} unit`
                    : "Tidak tercapai"}
                </p>
                <p className="mt-0.5 text-[11px] text-[#535461]">
                  Minimal penjualan untuk menutup biaya tetap
                </p>
              </div>
            </div>

            <p className="rounded-xl bg-[#5266EB10] px-3.5 py-2.5 text-xs text-[#272735]">
              Tip: Hasil simulasi ini otomatis dapat disertakan saat Anda menekan{" "}
              <strong>Tanya AI Advisor</strong> agar strategi yang diberikan selaras dengan hitungan
              modal Anda.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
