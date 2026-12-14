export const DASHBOARD_CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

export const DASHBOARD_SERIES_COLORS = {
  primary: DASHBOARD_CHART_COLORS[0],
  secondary: DASHBOARD_CHART_COLORS[1],
  tertiary: DASHBOARD_CHART_COLORS[2],
  quaternary: DASHBOARD_CHART_COLORS[3],
  quinary: DASHBOARD_CHART_COLORS[4],
} as const;
