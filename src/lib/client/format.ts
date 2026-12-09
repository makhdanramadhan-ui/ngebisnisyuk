import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { BUSINESS_CATEGORIES, CATEGORY_LABELS } from "@/lib/scoring/constants";
import type { BusinessCategory, ScoreLabel } from "@/lib/scoring/types";
import { searchCategories } from "./categorySearch";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(value: number): string {
  const isNegative = value < 0;
  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.abs(value));
  return isNegative ? `-${formatted}` : formatted;
}

export function formatNumber(value: number, maxFractionDigits = 1): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatDateId(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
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

export function resolveCanonicalCategory(jenis?: string | null): BusinessCategory | null {
  if (!jenis) return null;
  const normalized = jenis.trim().toLowerCase();
  const exact = BUSINESS_CATEGORIES.find(
    (category) => category === normalized || CATEGORY_LABELS[category].toLowerCase() === normalized,
  );
  return exact ?? searchCategories(jenis)[0] ?? null;
}

export function getScoreTone(score: number | null, label?: ScoreLabel | null) {
  if (score === null) {
    return {
      text: "text-muted",
      bg: "bg-line/8",
      border: "border-line/15",
      badgeText: "Belum terkalibrasi",
    };
  }
  if (score >= 60) {
    return {
      text: "text-success",
      bg: "bg-success-strong/20",
      border: "border-success/30",
      badgeText: label ?? "Berpeluang",
    };
  }
  if (score >= 40) {
    return {
      text: "text-warning",
      bg: "bg-warning-strong/20",
      border: "border-warning/30",
      badgeText: label ?? "Sedang",
    };
  }
  return {
    text: "text-danger",
    bg: "bg-danger-strong/20",
    border: "border-danger/30",
    badgeText: label ?? "Jenuh / berisiko",
  };
}
