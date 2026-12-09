import { BUSINESS_CATEGORIES, CATEGORY_META } from "./constants";
import type { BusinessCategory } from "@/lib/scoring/types";

function toSearchWords(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

const SEARCH_INDEX = BUSINESS_CATEGORIES.map((category) => {
  const meta = CATEGORY_META[category];
  return {
    category,
    primary: toSearchWords(`${category} ${meta.label} ${meta.shortLabel}`),
    secondary: toSearchWords(`${meta.hint} ${meta.keywords.join(" ")}`),
  };
});

export function searchCategories(query: string): BusinessCategory[] {
  const tokens = toSearchWords(query);
  if (tokens.length === 0) {
    return [...BUSINESS_CATEGORIES];
  }

  return SEARCH_INDEX.map(({ category, primary, secondary }) => {
    let rank = 0;
    for (const token of tokens) {
      if (primary.some((word) => word.startsWith(token))) rank += 2;
      else if (secondary.some((word) => word.startsWith(token))) rank += 1;
      else return null;
    }
    return { category, rank };
  })
    .filter((match) => match !== null)
    .sort((a, b) => b.rank - a.rank)
    .map((match) => match.category);
}
