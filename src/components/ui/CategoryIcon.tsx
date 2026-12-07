import {
  Coffee,
  Cross,
  Printer,
  Scissors,
  Shirt,
  ShoppingBag,
  Utensils,
  Wrench,
} from "lucide-react";
import type { BusinessCategory } from "@/lib/scoring/types";

type CategoryIconProps = {
  category: BusinessCategory;
  className?: string;
};

export function CategoryIcon({ category, className = "h-5 w-5" }: CategoryIconProps) {
  switch (category) {
    case "kuliner":
      return <Utensils className={className} aria-hidden="true" />;
    case "kafe":
      return <Coffee className={className} aria-hidden="true" />;
    case "minimarket":
      return <ShoppingBag className={className} aria-hidden="true" />;
    case "laundry":
      return <Shirt className={className} aria-hidden="true" />;
    case "fotokopi":
      return <Printer className={className} aria-hidden="true" />;
    case "apotek":
      return <Cross className={className} aria-hidden="true" />;
    case "barbershop":
      return <Scissors className={className} aria-hidden="true" />;
    case "bengkel":
      return <Wrench className={className} aria-hidden="true" />;
  }
}
