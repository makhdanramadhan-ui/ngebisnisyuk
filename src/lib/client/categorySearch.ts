import { BUSINESS_CATEGORIES, CATEGORY_META } from "./constants";
import type { BusinessCategory } from "@/lib/scoring/types";

export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const SEARCH_INDEX = BUSINESS_CATEGORIES.map((category) => {
  const meta = CATEGORY_META[category];
  const primary = normalizeSearchText(
    `${category.replace(/_/g, " ")} ${meta.label} ${meta.shortLabel}`,
  );
  const secondary = normalizeSearchText(`${meta.hint} ${meta.keywords.join(" ")}`);
  return { category, primary, secondary };
});

export function searchCategories(query: string): BusinessCategory[] {
  const tokens = normalizeSearchText(query).split(" ").filter(Boolean);
  if (tokens.length === 0) {
    return [...BUSINESS_CATEGORIES];
  }

  return SEARCH_INDEX.map(({ category, primary, secondary }) => {
    let rank = 0;
    for (const token of tokens) {
      if (primary.includes(token)) rank += 2;
      else if (secondary.includes(token)) rank += 1;
      else return null;
    }
    return { category, rank };
  })
    .filter((match) => match !== null)
    .sort((a, b) => b.rank - a.rank)
    .map((match) => match.category);
}
