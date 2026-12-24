import type { Locale } from "@/lib/client/locale";

export type LocalizedText = {
  id: string;
  en: string;
};

export type TestimonialEntry = {
  id: string;
  slot: "founder-bagas" | "founder-akhdan" | "parfum" | "token-ai";
  name: string;
  initials: string;
  role: LocalizedText;
  shop?: { href: string; label: LocalizedText };
  headline?: LocalizedText;
  quote: LocalizedText;
  avatarBg: string;
  avatarText: string;
};

export const LANDING_TESTIMONIALS: Record<TestimonialEntry["slot"], TestimonialEntry> = {
  "founder-bagas": {
    id: "founder-bagas",
    slot: "founder-bagas",
    name: "Bagas",
    initials: "BG",
    role: {
      id: "Founder",
      en: "Founder",
    },
    headline: {
      id: "Kami bangun Ngebisnisyuk! agar mulai bisnis tidak lagi sekadar menebak-nebak.",
      en: "We built Ngebisnisyuk! so starting a business no longer relies on guesswork.",
    },
    quote: {
      id: "Banyak usaha bagus berhenti bukan karena produknya kurang, tapi karena salah baca persaingan lokasi atau margin tergerus biaya tersembunyi. Di sini semua angka dihitung transparan sebelum modal keluar.",
      en: "Many promising ventures stall not because of the product, but because of misjudged local competition or hidden cost erosion. Here every number is computed transparently before capital is spent.",
    },
    avatarBg: "var(--chart-2)",
    avatarText: "#05080F",
  },

  "founder-akhdan": {
    id: "founder-akhdan",
    slot: "founder-akhdan",
    name: "Akhdan",
    initials: "AK",
    role: {
      id: "Founder",
      en: "Founder",
    },
    quote: {
      id: "Fitur Asisten AI-nya jadi teman diskusi paling praktis buat menyusun strategi bisnis. Tinggal tanya dari hasil analisis kita, langsung keluar langkah diferensiasi, promosi, sampai rencana aksi 30 hari yang siap dijalankan.",
      en: "The AI Assistant is the most practical sparring partner for shaping business strategy. Ask directly from your analysis results and it maps out positioning, promotions, and an actionable 30-day plan.",
    },
    avatarBg: "var(--chart-1)",
    avatarText: "#FFFFFF",
  },

  parfum: {
    id: "friend-parfum",
    slot: "parfum",
    name: "Wira Setyo Adi",
    initials: "WS",
    role: {
      id: "Pemilik usaha parfum lokal",
      en: "Local perfume business owner",
    },
    shop: {
      href: "https://shopee.co.id/manggo_ploved?tab=shop",
      label: { id: "Toko di Shopee", en: "Shopee store" },
    },
    headline: {
      id: "Harga jual & margin bersih ketahuan sebelum stok botol",
      en: "Selling price & net margin verified before stocking bottles",
    },
    quote: {
      id: "Biasanya pusing hitung potongan admin Shopee, iklan, sama bubble wrap botol kaca. Di sini langsung kelihatan harga aman dan target order harian.",
      en: "Calculating Shopee admin fees, ads, and glass-bottle packaging used to be a headache. Here you immediately see the safe selling price and daily order target.",
    },
    avatarBg: "var(--chart-1)",
    avatarText: "#FFFFFF",
  },

  "token-ai": {
    id: "friend-token-ai",
    slot: "token-ai",
    name: "Ahdi Khalida Fathir",
    initials: "AK",
    role: {
      id: "Pemilik usaha token AI",
      en: "AI token business owner",
    },
    shop: {
      href: "https://thirtystore.com/",
      label: { id: "Situs toko", en: "Store website" },
    },
    headline: {
      id: "Mode custom bantu atur struktur harga produk digital",
      en: "Custom mode clarifies pricing for digital products",
    },
    quote: {
      id: "Untuk produk non-fisik seperti layanan token AI, fitur produk custom dan simulasi biaya iklan per order bikin struktur harga paket jauh lebih terukur sebelum promo jalan.",
      en: "For digital offerings like AI token packages, custom product mode and ad-cost simulation made our pricing tiers much sharper before launching promos.",
    },
    avatarBg: "var(--chart-2)",
    avatarText: "#05080F",
  },
};

export function pickText(text: LocalizedText, locale: Locale): string {
  return locale === "en" ? text.en : text.id;
}
