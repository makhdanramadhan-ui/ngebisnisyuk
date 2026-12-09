import {
  Baby,
  BedDouble,
  Car,
  Carrot,
  ChefHat,
  Coffee,
  Croissant,
  Cross,
  CupSoda,
  Droplets,
  Dumbbell,
  Flower2,
  Gamepad2,
  Gem,
  Glasses,
  GraduationCap,
  Hammer,
  IceCreamCone,
  Laptop,
  type LucideIcon,
  PawPrint,
  Printer,
  Ruler,
  Scissors,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  SprayCan,
  ToyBrick,
  Utensils,
  WashingMachine,
  Wrench,
} from "lucide-react";
import type { BusinessCategory } from "@/lib/scoring/types";

const CATEGORY_ICONS: Record<BusinessCategory, LucideIcon> = {
  kuliner: Utensils,
  kafe: Coffee,
  angkringan: CupSoda,
  toko_roti: Croissant,
  minuman_kekinian: IceCreamCone,
  katering: ChefHat,
  depot_air: Droplets,
  minimarket: ShoppingBag,
  toko_buah_sayur: Carrot,
  toko_pakaian: Shirt,
  konter_hp: Smartphone,
  toko_elektronik: Laptop,
  toko_bangunan: Hammer,
  toko_kosmetik: Gem,
  petshop: PawPrint,
  toko_bunga: Flower2,
  toko_mainan: ToyBrick,
  optik: Glasses,
  fotokopi: Printer,
  laundry: WashingMachine,
  barbershop: Scissors,
  jasa_jahit: Ruler,
  apotek: Cross,
  klinik_kecantikan: Sparkles,
  gym: Dumbbell,
  bengkel: Wrench,
  bengkel_mobil: Car,
  cuci_kendaraan: SprayCan,
  bimbel: GraduationCap,
  penitipan_anak: Baby,
  kos: BedDouble,
  warnet_rental: Gamepad2,
};

type CategoryIconProps = {
  category: BusinessCategory;
  className?: string;
};

export function CategoryIcon({ category, className = "h-5 w-5" }: CategoryIconProps) {
  const Icon = CATEGORY_ICONS[category];
  return <Icon className={className} aria-hidden="true" />;
}
