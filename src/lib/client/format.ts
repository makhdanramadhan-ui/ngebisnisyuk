import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { BUSINESS_CATEGORIES, CATEGORY_LABELS } from "@/lib/scoring/constants";
import type { BusinessCategory, ScoreLabel } from "@/lib/scoring/types";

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
  if ((BUSINESS_CATEGORIES as readonly string[]).includes(normalized)) {
    return normalized as BusinessCategory;
  }
  for (const cat of BUSINESS_CATEGORIES) {
    if (CATEGORY_LABELS[cat].toLowerCase() === normalized) {
      return cat;
    }
    if (normalized.includes(cat)) {
      return cat;
    }
  }
  if (normalized.includes("kopi") || normalized.includes("cafe")) return "kafe";
  if (normalized.includes("makan") || normalized.includes("warung")) return "kuliner";
  if (normalized.includes("kelontong") || normalized.includes("sembako")) return "minimarket";
  if (normalized.includes("atk") || normalized.includes("cetak")) return "fotokopi";
  if (normalized.includes("salon") || normalized.includes("pangkas")) return "barbershop";
  if (normalized.includes("motor") || normalized.includes("servis")) return "bengkel";
  return null;
}

export function getScoreTone(score: number | null, label?: ScoreLabel | null) {
  if (score === null) {
    return {
      text: "text-[#535461]",
      bg: "bg-[#EDEDF3]",
      border: "border-[#C3C3CC]",
      badgeText: "Belum terkalibrasi",
    };
  }
  if (score >= 60) {
    return {
      text: "text-[#188554]",
      bg: "bg-[#ECFDF3]",
      border: "border-[#188554]/25",
      badgeText: label ?? "Berpeluang",
    };
  }
  if (score >= 40) {
    return {
      text: "text-[#C45000]",
      bg: "bg-[#FFF6ED]",
      border: "border-[#C45000]/25",
      badgeText: label ?? "Sedang",
    };
  }
  return {
    text: "text-[#D03275]",
    bg: "bg-[#FDF2F7]",
    border: "border-[#D03275]/25",
    badgeText: label ?? "Jenuh / berisiko",
  };
}
