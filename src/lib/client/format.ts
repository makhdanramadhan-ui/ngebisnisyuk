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
      text: "text-[#C3C3CC]",
      bg: "bg-white/8",
      border: "border-white/15",
      badgeText: "Belum terkalibrasi",
    };
  }
  if (score >= 60) {
    return {
      text: "text-[#77C599]",
      bg: "bg-[#188554]/20",
      border: "border-[#77C599]/30",
      badgeText: label ?? "Berpeluang",
    };
  }
  if (score >= 40) {
    return {
      text: "text-[#FC9B6F]",
      bg: "bg-[#C45000]/20",
      border: "border-[#FC9B6F]/30",
      badgeText: label ?? "Sedang",
    };
  }
  return {
    text: "text-[#FC92B4]",
    bg: "bg-[#D03275]/20",
    border: "border-[#FC92B4]/30",
    badgeText: label ?? "Jenuh / berisiko",
  };
}
