import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale } from "@/lib/client/locale";
import { BUSINESS_CATEGORIES, CATEGORY_LABELS } from "@/lib/scoring/constants";
import type { BusinessCategory, ScoreLabel } from "@/lib/scoring/types";
import { searchCategories } from "./categorySearch";

const INTL_LOCALE: Record<Locale, string> = {
  id: "id-ID",
  en: "en-US",
};

const SCORE_LABELS_EN: Record<ScoreLabel, string> = {
  Berpeluang: "Promising",
  Sedang: "Moderate",
  "Jenuh / berisiko": "Saturated / risky",
};

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(value: number, locale: Locale = "id"): string {
  const isNegative = value < 0;
  const formatted = new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.abs(value));
  return isNegative ? `-${formatted}` : formatted;
}

export function formatNumber(
  value: number,
  maxFractionDigits = 1,
  locale: Locale = "id",
): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatCompactIdr(
  value: number,
  locale: Locale = "id",
  options: { maxFractionDigits?: number; unit?: "auto" | "k" | "m"; signed?: boolean } = {},
): string {
  const { maxFractionDigits = 1, unit = "auto", signed = false } = options;
  const useMillions = unit === "m" || (unit === "auto" && Math.abs(value) >= 1_000_000);
  const divisor = useMillions ? 1_000_000 : 1_000;
  const suffix = useMillions ? (locale === "en" ? "M" : "jt") : locale === "en" ? "K" : "rb";
  const scaled = value / divisor;
  const formatted = formatNumber(scaled, maxFractionDigits, locale);
  const prefix = signed && value > 0 ? "+" : "";
  return `${prefix}${formatted}${suffix}`;
}

export function formatDateId(isoString: string, locale: Locale = "id"): string {
  try {
    return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export const formatDate = formatDateId;

export function formatScoreLabel(label: ScoreLabel, locale: Locale = "id"): string {
  return locale === "en" ? SCORE_LABELS_EN[label] : label;
}

export function resolveCanonicalCategory(jenis?: string | null): BusinessCategory | null {
  if (!jenis) return null;
  const normalized = jenis.trim().toLowerCase();
  const exact = BUSINESS_CATEGORIES.find(
    (category) => category === normalized || CATEGORY_LABELS[category].toLowerCase() === normalized,
  );
  return exact ?? searchCategories(jenis)[0] ?? null;
}

export function getScoreTone(
  score: number | null,
  label?: ScoreLabel | null,
  locale: Locale = "id",
) {
  if (score === null) {
    return {
      text: "text-muted",
      bg: "bg-line/8",
      border: "border-line/15",
      badgeText: locale === "en" ? "Uncalibrated" : "Belum terkalibrasi",
    };
  }
  if (score >= 60) {
    return {
      text: "text-success",
      bg: "bg-success-strong/20",
      border: "border-success/30",
      badgeText: label ? formatScoreLabel(label, locale) : locale === "en" ? "Promising" : "Berpeluang",
    };
  }
  if (score >= 40) {
    return {
      text: "text-warning",
      bg: "bg-warning-strong/20",
      border: "border-warning/30",
      badgeText: label ? formatScoreLabel(label, locale) : locale === "en" ? "Moderate" : "Sedang",
    };
  }
  return {
    text: "text-danger",
    bg: "bg-danger-strong/20",
    border: "border-danger/30",
    badgeText: label
      ? formatScoreLabel(label, locale)
      : locale === "en"
        ? "Saturated / risky"
        : "Jenuh / berisiko",
  };
}
