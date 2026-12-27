"use client";

import { AlertTriangle, TrendingUp } from "lucide-react";
import { cn, formatNumber, formatRupiah } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { computePricingTiers, computeScenarioTiers } from "@/lib/finance/scenarios";

export function ScenarioAndPricingSummary({
  initialCapital,
  sellingPrice,
  unitVariableCost,
  fixedMonthlyCost,
  dailyUnits,
  openDaysPerMonth,
  feeAndAdsPct = 0,
  marketMedianPrice = null,
}: {
  initialCapital: number;
  sellingPrice: number;
  unitVariableCost: number;
  fixedMonthlyCost: number;
  dailyUnits: number;
  openDaysPerMonth: number;
  feeAndAdsPct?: number;
  marketMedianPrice?: number | null;
}) {
  const { locale } = useLocale();

  const scenarios = computeScenarioTiers({
    initialCapital,
    sellingPrice,
    unitVariableCost,
    fixedMonthlyCost,
    dailyUnits,
    openDaysPerMonth,
    feeAndAdsPct,
  });

  const pricing = computePricingTiers({
    unitVariableCost,
    fixedMonthlyCost,
    monthlyUnits: Math.max(1, dailyUnits * openDaysPerMonth),
    feeAndAdsPct,
    marketMedianPrice,
  });

  const scenarioLabels = {
    pessimistic: tx(locale, "Pesimis (60%)", "Pessimistic (60%)"),
    base: tx(locale, "Basis (100%)", "Base (100%)"),
    optimistic: tx(locale, "Optimis (140%)", "Optimistic (140%)"),
  };

  return (
    <div className="space-y-4 rounded-2xl border border-line/10 bg-raised/70 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-accent-soft" aria-hidden="true" />
          <h5 className="text-xs font-semibold uppercase tracking-[0.06em] text-strong">
            {tx(locale, "Skenario & Rekomendasi Harga", "Scenarios & Pricing Tiers")}
          </h5>
        </div>
        <span className="text-[11px] text-muted">
          {openDaysPerMonth} {tx(locale, "hari/bln", "days/mo")}
        </span>
      </div>

      {/* Pessimistic / Base / Optimistic */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {scenarios.map((tier) => (
          <div
            key={tier.id}
            className={cn(
              "rounded-xl border p-3 text-xs",
              tier.id === "base"
                ? "border-accent/35 bg-accent/10"
                : tier.isLoss
                  ? "border-danger/30 bg-danger-strong/15"
                  : "border-line/10 bg-surface/70",
            )}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-medium text-strong">{scenarioLabels[tier.id]}</span>
              <span className="font-mono text-[10px] text-muted">
                {tier.dailyUnits} {tx(locale, "unit/hr", "u/day")}
              </span>
            </div>
            <p
              className={cn(
                "mt-1.5 whitespace-nowrap font-mono text-xs font-semibold tabular-nums",
                tier.isLoss ? "text-danger" : "text-success",
              )}
            >
              {formatRupiah(tier.monthlyNetProfit, locale)}
              <span className="block text-[10px] font-normal text-muted">
                {tx(locale, "per bulan", "per month")}
              </span>
            </p>
            <p className="mt-1 text-[10px] text-muted">
              {tier.isLoss ? (
                <span className="inline-flex items-center gap-1 text-danger">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  {tx(locale, "Rugi — belum balik modal", "Loss — no payback")}
                </span>
              ) : tier.bepMonths !== null ? (
                <span>
                  BEP: {formatNumber(tier.bepMonths, 1, locale)} {tx(locale, "bln", "mo")}
                </span>
              ) : (
                <span>{tx(locale, "Impas (BEP belum tercapai)", "Break-even not reached")}</span>
              )}
            </p>
          </div>
        ))}
      </div>

      {/* Min-safe / Competitive / Premium Pricing */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-line/10 bg-surface/60 p-2.5 text-xs">
          <p className="text-[10px] uppercase tracking-wide text-muted">
            {tx(locale, "Harga Aman Minimum", "Min-Safe Price")}
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-strong">
            {formatRupiah(pricing.minSafePrice, locale)}
          </p>
          <p className="mt-0.5 text-[10px] text-muted">
            {tx(locale, "Menutup HPP + biaya tetap", "Covers variable + fixed costs")}
          </p>
        </div>

        <div className="rounded-xl border border-accent/30 bg-accent/8 p-2.5 text-xs">
          <p className="text-[10px] uppercase tracking-wide text-accent-soft">
            {tx(locale, "Harga Kompetitif", "Competitive Price")}
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-strong">
            {formatRupiah(pricing.competitivePrice, locale)}
          </p>
          <p className="mt-0.5 text-[10px] text-muted">
            {pricing.hasMarketBenchmark
              ? tx(locale, "Selaras median pasar", "Aligned with market median")
              : tx(locale, "+15% di atas batas aman", "+15% above min-safe")}
          </p>
        </div>

        <div className="rounded-xl border border-line/10 bg-surface/60 p-2.5 text-xs">
          <p className="text-[10px] uppercase tracking-wide text-muted">
            {tx(locale, "Harga Premium", "Premium Price")}
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-strong">
            {formatRupiah(pricing.premiumPrice, locale)}
          </p>
          <p className="mt-0.5 text-[10px] text-muted">
            {tx(locale, "Perlu diferensiasi nilai", "Requires value differentiation")}
          </p>
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-muted">
        {tx(
          locale,
          `Asumsi: ${openDaysPerMonth} hari buka/bulan, biaya variabel ${formatRupiah(unitVariableCost, locale)}/unit${feeAndAdsPct > 0 ? ` + potongan ${feeAndAdsPct}%` : ""}, biaya tetap ${formatRupiah(fixedMonthlyCost, locale)}/bln. Angka negatif menunjukkan skenario rugi.`,
          `Assumptions: ${openDaysPerMonth} open days/month, variable cost ${formatRupiah(unitVariableCost, locale)}/unit${feeAndAdsPct > 0 ? ` + ${feeAndAdsPct}% fees` : ""}, fixed cost ${formatRupiah(fixedMonthlyCost, locale)}/mo. Negative values indicate loss scenarios.`,
        )}
      </p>
    </div>
  );
}
