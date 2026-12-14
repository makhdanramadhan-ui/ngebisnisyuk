export const DASHBOARD_CHART_COLORS = [
  "#4F7DF0",
  "#3B63C8",
  "#2E4EA6",
  "#243C80",
  "#1B2D5C",
] as const;

export const DASHBOARD_SERIES_COLORS = {
  primary: DASHBOARD_CHART_COLORS[0],
  secondary: DASHBOARD_CHART_COLORS[1],
  tertiary: DASHBOARD_CHART_COLORS[2],
  quaternary: DASHBOARD_CHART_COLORS[3],
  quinary: DASHBOARD_CHART_COLORS[4],
} as const;
