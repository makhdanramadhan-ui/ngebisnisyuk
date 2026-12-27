export type ScenarioTier = {
  id: "pessimistic" | "base" | "optimistic";
  factor: number;
  dailyUnits: number;
  monthlyUnits: number;
  monthlyRevenue: number;
  monthlyCost: number;
  monthlyNetProfit: number;
  bepMonths: number | null;
  isLoss: boolean;
};

export type PricingTiers = {
  minSafePrice: number;
  competitivePrice: number;
  premiumPrice: number;
  hasMarketBenchmark: boolean;
};

export function computeScenarioTiers(params: {
  initialCapital: number;
  sellingPrice: number;
  unitVariableCost: number;
  fixedMonthlyCost: number;
  dailyUnits: number;
  openDaysPerMonth: number;
  feeAndAdsPct?: number;
}): ScenarioTier[] {
  const days = Math.max(1, Math.round(params.openDaysPerMonth));
  const totalUnitCost =
    params.unitVariableCost + (params.sellingPrice * (params.feeAndAdsPct ?? 0)) / 100;
  const tiers: Array<{ id: ScenarioTier["id"]; factor: number }> = [
    { id: "pessimistic", factor: 0.6 },
    { id: "base", factor: 1.0 },
    { id: "optimistic", factor: 1.4 },
  ];

  return tiers.map(({ id, factor }) => {
    const dailyUnits = Math.max(0, Math.round(params.dailyUnits * factor));
    const monthlyUnits = dailyUnits * days;
    const monthlyRevenue = Math.round(monthlyUnits * params.sellingPrice);
    const monthlyCost = Math.round(monthlyUnits * totalUnitCost + params.fixedMonthlyCost);
    const monthlyNetProfit = monthlyRevenue - monthlyCost;
    const bepMonths =
      monthlyNetProfit > 0 && params.initialCapital > 0
        ? Math.round((params.initialCapital / monthlyNetProfit) * 10) / 10
        : null;

    return {
      id,
      factor,
      dailyUnits,
      monthlyUnits,
      monthlyRevenue,
      monthlyCost,
      monthlyNetProfit,
      bepMonths,
      isLoss: monthlyNetProfit < 0,
    };
  });
}

export function computePricingTiers(params: {
  unitVariableCost: number;
  fixedMonthlyCost: number;
  monthlyUnits: number;
  feeAndAdsPct?: number;
  marketMedianPrice?: number | null;
}): PricingTiers {
  const safeUnits = Math.max(1, params.monthlyUnits);
  const feeRatio = Math.min(0.8, Math.max(0, (params.feeAndAdsPct ?? 0) / 100));
  const rawBreakEvenUnitPrice =
    (params.unitVariableCost + params.fixedMonthlyCost / safeUnits) / Math.max(0.2, 1 - feeRatio);

  const roundTo100 = (n: number) => Math.max(100, Math.ceil(n / 100) * 100);

  const minSafePrice = roundTo100(rawBreakEvenUnitPrice);
  const hasMarketBenchmark =
    typeof params.marketMedianPrice === "number" &&
    Number.isFinite(params.marketMedianPrice) &&
    params.marketMedianPrice > 0;

  const competitivePrice = hasMarketBenchmark
    ? roundTo100(Math.max(minSafePrice * 1.05, params.marketMedianPrice!))
    : roundTo100(minSafePrice * 1.15);

  const premiumPrice = roundTo100(Math.max(competitivePrice * 1.2, minSafePrice * 1.35));

  return {
    minSafePrice,
    competitivePrice,
    premiumPrice,
    hasMarketBenchmark,
  };
}
