export function ceilWithPrecision(value: number): number {
  return Math.ceil(Number(value.toFixed(9)));
}

export function paybackMonths(initialCapital: number, monthlyNetProfit: number): number | null {
  if (initialCapital <= 0 || monthlyNetProfit <= 0) return null;
  return ceilWithPrecision((initialCapital / monthlyNetProfit) * 10) / 10;
}
