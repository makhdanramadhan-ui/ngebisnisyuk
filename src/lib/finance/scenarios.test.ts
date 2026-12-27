import { describe, expect, it } from "vitest";
import { computePricingTiers, computeScenarioTiers } from "./scenarios";

describe("computeScenarioTiers", () => {
  it("computes pessimistic, base, and optimistic tiers including loss case", () => {
    const tiers = computeScenarioTiers({
      initialCapital: 15_000_000,
      sellingPrice: 20_000,
      unitVariableCost: 12_000,
      fixedMonthlyCost: 3_500_000,
      dailyUnits: 20,
      openDaysPerMonth: 26,
    });

    expect(tiers).toHaveLength(3);
    expect(tiers[0].id).toBe("pessimistic");
    expect(tiers[0].isLoss).toBe(true);
    expect(tiers[0].bepMonths).toBeNull();

    expect(tiers[1].id).toBe("base");
    expect(tiers[1].isLoss).toBe(false);
    expect(tiers[1].monthlyNetProfit).toBe(660_000);
    expect(tiers[1].bepMonths).toBe(22.7);

    expect(tiers[2].id).toBe("optimistic");
    expect(tiers[2].isLoss).toBe(false);
    expect(tiers[2].monthlyNetProfit).toBeGreaterThan(tiers[1].monthlyNetProfit);
  });

  it("deducts marketplace fees and ads from every tier", () => {
    const tiers = computeScenarioTiers({
      initialCapital: 4_500_000,
      sellingPrice: 40_000,
      unitVariableCost: 20_000,
      fixedMonthlyCost: 1_500_000,
      dailyUnits: 10,
      openDaysPerMonth: 25,
      feeAndAdsPct: 12.5,
    });

    expect(tiers.map((tier) => tier.dailyUnits)).toEqual([6, 10, 14]);
    expect(tiers.map((tier) => tier.monthlyNetProfit)).toEqual([750_000, 2_250_000, 3_750_000]);
    expect(tiers[1].bepMonths).toBe(2);
  });
});

describe("computePricingTiers", () => {
  it("produces ordered minSafe <= competitive <= premium pricing tiers", () => {
    const pricing = computePricingTiers({
      unitVariableCost: 15_000,
      fixedMonthlyCost: 2_000_000,
      monthlyUnits: 400,
      feeAndAdsPct: 12,
      marketMedianPrice: 30_000,
    });

    expect(pricing.hasMarketBenchmark).toBe(true);
    expect(pricing.minSafePrice).toBeLessThanOrEqual(pricing.competitivePrice);
    expect(pricing.competitivePrice).toBeLessThanOrEqual(pricing.premiumPrice);
  });
});
