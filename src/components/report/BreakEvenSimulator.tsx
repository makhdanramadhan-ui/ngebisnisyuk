"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, AlertTriangle, Calculator, Loader2, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ScenarioAndPricingSummary } from "@/components/finance/ScenarioAndPricingSummary";
import { runBreakEvenSimulation } from "@/lib/client/api";
import { cn, formatNumber, formatRupiah } from "@/lib/client/format";
import { tx, useLocale, type Locale } from "@/lib/client/locale";
import type { BreakEvenInput, BreakEvenResult } from "@/lib/finance/breakEven";

function buildSimulatorFormSchema(locale: Locale) {
  return z.object({
    modalAwal: z
      .number({
        message: tx(locale, "Masukkan angka modal awal", "Enter the initial capital amount"),
      })
      .positive(tx(locale, "Harus lebih dari 0", "Must be greater than 0")),
    hargaJual: z
      .number({ message: tx(locale, "Masukkan harga jual", "Enter the selling price") })
      .positive(tx(locale, "Harus lebih dari 0", "Must be greater than 0")),
    hppPerUnit: z
      .number({ message: tx(locale, "Masukkan HPP per unit", "Enter the cost per unit") })
      .min(0, tx(locale, "Tidak boleh negatif", "Cannot be negative")),
    biayaBulanan: z
      .number({
        message: tx(locale, "Masukkan biaya tetap bulanan", "Enter the monthly fixed cost"),
      })
      .min(0, tx(locale, "Tidak boleh negatif", "Cannot be negative")),
    penjualanPerHari: z
      .number({
        message: tx(locale, "Wajib diisi sesuai perkiraan Anda", "Required based on your estimate"),
      })
      .min(0, tx(locale, "Tidak boleh negatif", "Cannot be negative")),
    hariBukaPerBulan: z
      .number({ message: tx(locale, "Masukkan hari buka", "Enter the open days") })
      .int(tx(locale, "Harus bilangan bulat", "Must be a whole number"))
      .min(1, tx(locale, "Minimal 1 hari", "At least 1 day"))
      .max(31, tx(locale, "Maksimal 31 hari", "At most 31 days")),
  });
}

type SimulatorFormValues = z.infer<ReturnType<typeof buildSimulatorFormSchema>>;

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
  const { locale } = useLocale();
  const [result, setResult] = useState<BreakEvenResult | null>(initialResult ?? null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const formSchema = useMemo(() => buildSimulatorFormSchema(locale), [locale]);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<SimulatorFormValues>({
    resolver: zodResolver(formSchema),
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
      setApiError(
        err instanceof Error
          ? err.message
          : tx(
              locale,
              "Gagal menghitung simulasi balik modal.",
              "Failed to calculate the break-even simulation.",
            ),
      );
    } finally {
      setIsCalculating(false);
    }
  });

  const statusConfig = result
    ? result.status === "untung"
      ? {
          label: tx(locale, "Untung", "Profitable"),
          bg: "bg-success-strong/20",
          text: "text-success",
          border: "border-success-strong/25",
        }
      : result.status === "impas"
        ? {
            label: tx(locale, "Impas", "Break-even"),
            bg: "bg-warning-strong/20",
            text: "text-warning",
            border: "border-warning-strong/25",
          }
        : {
            label: tx(locale, "Rugi", "Loss"),
            bg: "bg-danger-strong/20",
            text: "text-danger",
            border: "border-danger-strong/25",
          }
    : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Input Form */}
      <form onSubmit={onSubmit} className="mercury-card rounded-3xl p-5 sm:p-6 lg:col-span-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {tx(locale, "Simulasi Keuangan Deterministik", "Deterministic Financial Simulation")}
          </span>
        </div>
        <h3 className="mt-1 text-lg font-[480] text-strong sm:text-xl">
          {tx(
            locale,
            "Simulasi Modal & Balik Modal (BEP)",
            "Capital & Break-Even Simulation (BEP)",
          )}
        </h3>
        <p className="mt-1 text-xs text-muted">
          {tx(
            locale,
            "Seluruh angka penjualan harian diisi langsung oleh Anda — sistem tidak pernah mengarang estimasi omzet.",
            "All daily sales numbers are entered directly by you — the system never invents revenue estimates.",
          )}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="modalAwal" className="block text-xs font-medium text-body">
              {tx(locale, "Modal Awal (Rp)", "Initial Capital (IDR)")}
            </label>
            <input
              id="modalAwal"
              type="number"
              min={1}
              placeholder="15000000"
              {...register("modalAwal", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-body focus-visible:outline-2 focus-visible:outline-accent"
            />
            {errors.modalAwal && (
              <p className="mt-1 text-xs text-danger">{errors.modalAwal.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="biayaBulanan" className="block text-xs font-medium text-body">
              {tx(locale, "Biaya Tetap Bulanan (Rp)", "Monthly Fixed Costs (IDR)")}
            </label>
            <input
              id="biayaBulanan"
              type="number"
              min={0}
              placeholder="3000000"
              {...register("biayaBulanan", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-body focus-visible:outline-2 focus-visible:outline-accent"
            />
            <p className="mt-0.5 text-[11px] text-muted">
              {tx(locale, "Sewa, listrik, gaji, internet", "Rent, electricity, salaries, internet")}
            </p>
            {errors.biayaBulanan && (
              <p className="mt-1 text-xs text-danger">{errors.biayaBulanan.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="hargaJual" className="block text-xs font-medium text-body">
              {tx(locale, "Harga Jual per Unit (Rp)", "Selling Price per Unit (IDR)")}
            </label>
            <input
              id="hargaJual"
              type="number"
              min={1}
              placeholder="20000"
              {...register("hargaJual", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-body focus-visible:outline-2 focus-visible:outline-accent"
            />
            {errors.hargaJual && (
              <p className="mt-1 text-xs text-danger">{errors.hargaJual.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="hppPerUnit" className="block text-xs font-medium text-body">
              {tx(locale, "HPP / Biaya Bahan per Unit (Rp)", "COGS / Material Cost per Unit (IDR)")}
            </label>
            <input
              id="hppPerUnit"
              type="number"
              min={0}
              placeholder="8000"
              {...register("hppPerUnit", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-body focus-visible:outline-2 focus-visible:outline-accent"
            />
            {errors.hppPerUnit && (
              <p className="mt-1 text-xs text-danger">{errors.hppPerUnit.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="penjualanPerHari" className="block text-xs font-medium text-body">
              {tx(locale, "Target Penjualan per Hari (Unit)", "Daily Sales Target (Units)")}
            </label>
            <input
              id="penjualanPerHari"
              type="number"
              min={0}
              placeholder="25"
              {...register("penjualanPerHari", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-body focus-visible:outline-2 focus-visible:outline-accent"
            />
            <p className="mt-0.5 text-[11px] text-muted">
              {tx(locale, "Asumsi pribadi Anda (unit/hari)", "Your own assumption (units/day)")}
            </p>
            {errors.penjualanPerHari && (
              <p className="mt-1 text-xs text-danger">{errors.penjualanPerHari.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="hariBukaPerBulan" className="block text-xs font-medium text-body">
              {tx(locale, "Hari Buka per Bulan", "Open Days per Month")}
            </label>
            <input
              id="hariBukaPerBulan"
              type="number"
              min={1}
              max={31}
              {...register("hariBukaPerBulan", { valueAsNumber: true })}
              className="mt-1 h-11 w-full rounded-xl border border-line/12 bg-raised px-3 text-sm tabular-nums text-body focus-visible:outline-2 focus-visible:outline-accent"
            />
            <p className="mt-0.5 text-[11px] text-muted">
              {tx(locale, "Default 26 hari (1–31)", "Default 26 days (1–31)")}
            </p>
            {errors.hariBukaPerBulan && (
              <p className="mt-1 text-xs text-danger">{errors.hariBukaPerBulan.message}</p>
            )}
          </div>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-strong/20 p-3 text-xs text-danger"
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
                <span>{tx(locale, "Menghitung...", "Calculating...")}</span>
              </>
            ) : (
              <>
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                <span>{tx(locale, "Hitung Simulasi BEP", "Calculate BEP Simulation")}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Output Panel */}
      <div className="mercury-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-6">
        {!result ? (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
              <Calculator className="h-6 w-6" aria-hidden="true" />
            </span>
            <h4 className="mt-4 text-base font-medium text-strong">
              {tx(locale, "Belum ada hasil simulasi", "No simulation results yet")}
            </h4>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">
              {tx(
                locale,
                "Isi modal awal, harga jual, HPP, biaya bulanan, dan target penjualan harian Anda di samping untuk melihat omzet, laba bersih, titik impas, dan estimasi balik modal.",
                "Fill in your initial capital, selling price, COGS, monthly costs, and daily sales target on the left to see revenue, net profit, break-even point, and payback estimate.",
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.05em] text-muted">
                  {tx(locale, "Hasil Proyeksi Bulanan", "Monthly Projection Results")}
                </p>
                <h4 className="mt-0.5 text-lg font-[480] text-strong">
                  {tx(locale, "Ringkasan Kelayakan", "Feasibility Summary")}
                </h4>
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
                  {tx(locale, "Status", "Status")}: {statusConfig.label}
                </span>
              )}
            </div>

            {/* Warnings for null unitImpas / null bepBulan */}
            {result.unitImpasPerBulan === null && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-strong/20 p-3.5 text-xs text-danger">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">
                    {tx(locale, "Margin kotor per unit ≤ Rp 0", "Gross margin per unit ≤ Rp 0")}
                  </p>
                  <p className="mt-0.5">
                    {tx(
                      locale,
                      "Harga jual lebih kecil atau sama dengan HPP per unit. Naikkan harga jual atau tekan HPP agar usaha bisa mencapai titik impas.",
                      "The selling price is less than or equal to the COGS per unit. Raise the selling price or reduce COGS so the business can reach break-even.",
                    )}
                  </p>
                </div>
              </div>
            )}

            {result.bepBulan === null && result.unitImpasPerBulan !== null && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-warning-strong/20 p-3.5 text-xs text-warning">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">
                    {tx(
                      locale,
                      "Belum balik modal dengan asumsi saat ini",
                      "Not yet profitable under the current assumptions",
                    )}
                  </p>
                  <p className="mt-0.5">
                    {tx(
                      locale,
                      "Laba bersih bulanan masih ≤ Rp 0. Anda perlu menjual minimal",
                      "Monthly net profit is still ≤ Rp 0. You need to sell at least",
                    )}{" "}
                    <strong className="tabular-nums">
                      {formatNumber(result.unitImpasPerBulan, 0, locale)}{" "}
                      {tx(locale, "unit/bulan", "units/month")}
                    </strong>{" "}
                    {tx(
                      locale,
                      "untuk menutup biaya tetap bulanan.",
                      "to cover monthly fixed costs.",
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line/10 bg-raised p-4">
                <p className="text-xs text-muted">
                  {tx(locale, "Estimasi Balik Modal (BEP)", "Payback Estimate (BEP)")}
                </p>
                <p className="mt-1 text-2xl font-[480] tabular-nums text-strong">
                  {result.bepBulan !== null
                    ? `${formatNumber(result.bepBulan, 1, locale)} ${tx(locale, "bulan", "months")}`
                    : "—"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {result.bepBulan !== null
                    ? tx(
                        locale,
                        "Dari modal awal ÷ laba bersih bulanan",
                        "From initial capital ÷ monthly net profit",
                      )
                    : tx(locale, "Perlu laba bersih positif", "Requires positive net profit")}
                </p>
              </div>

              <div className="rounded-2xl border border-line/10 bg-raised p-4">
                <p className="text-xs text-muted">
                  {tx(locale, "Laba Bersih Bulanan", "Monthly Net Profit")}
                </p>
                <p
                  className={cn(
                    "mt-1 text-2xl font-[480] tabular-nums",
                    result.labaBersihBulanan > 0
                      ? "text-success"
                      : result.labaBersihBulanan === 0
                        ? "text-warning"
                        : "text-danger",
                  )}
                >
                  {formatRupiah(result.labaBersihBulanan, locale)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                  {tx(locale, "Laba kotor/unit", "Gross profit/unit")}:{" "}
                  <span
                    className={result.labaKotorPerUnit < 0 ? "font-medium text-danger" : undefined}
                  >
                    {formatRupiah(result.labaKotorPerUnit, locale)}
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-line/10 bg-raised p-4">
                <p className="text-xs text-muted">
                  {tx(locale, "Omzet Bulanan", "Monthly Revenue")}
                </p>
                <p className="mt-1 text-xl font-[480] tabular-nums text-strong">
                  {formatRupiah(result.omzetBulanan, locale)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                  {tx(locale, "Total", "Total")} {formatNumber(result.unitPerBulan, 0, locale)}{" "}
                  {tx(locale, "unit / bulan", "units / month")}
                </p>
              </div>

              <div className="rounded-2xl border border-line/10 bg-raised p-4">
                <p className="text-xs text-muted">
                  {tx(locale, "Titik Impas (Unit / Bulan)", "Break-Even (Units / Month)")}
                </p>
                <p className="mt-1 text-xl font-[480] tabular-nums text-strong">
                  {result.unitImpasPerBulan !== null
                    ? `${formatNumber(result.unitImpasPerBulan, 0, locale)} ${tx(locale, "unit", "units")}`
                    : tx(locale, "Tidak tercapai", "Unreachable")}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {tx(
                    locale,
                    "Minimal penjualan untuk menutup biaya tetap",
                    "Minimum sales to cover fixed costs",
                  )}
                </p>
              </div>
            </div>

            <ScenarioAndPricingSummary
              initialCapital={Number(getValues("modalAwal")) || 0}
              sellingPrice={Number(getValues("hargaJual")) || 0}
              unitVariableCost={Number(getValues("hppPerUnit")) || 0}
              fixedMonthlyCost={Number(getValues("biayaBulanan")) || 0}
              dailyUnits={Number(getValues("penjualanPerHari")) || 0}
              openDaysPerMonth={Number(getValues("hariBukaPerBulan")) || 26}
            />

            <p className="rounded-xl bg-accent/18 px-3.5 py-2.5 text-xs text-body">
              {tx(
                locale,
                "Tip: Hasil simulasi ini otomatis dapat disertakan saat Anda menekan Tanya AI Advisor agar strategi yang diberikan selaras dengan hitungan modal Anda.",
                "Tip: This simulation can be included when you click Ask AI Advisor so the strategy aligns with your capital numbers.",
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
