import { BUSINESS_CATEGORIES, CATEGORY_META, CATEGORY_SECTORS } from "@/lib/client/constants";

type CategoryOptionsProps = {
  labelPrefix?: string;
};

export function CategoryOptions({ labelPrefix = "" }: CategoryOptionsProps) {
  return CATEGORY_SECTORS.map((sector) => (
    <optgroup key={sector.id} label={sector.label}>
      {BUSINESS_CATEGORIES.filter((category) => CATEGORY_META[category].sector === sector.id).map(
        (category) => (
          <option key={category} value={category}>
            {labelPrefix}
            {CATEGORY_META[category].label}
          </option>
        ),
      )}
    </optgroup>
  ));
}
