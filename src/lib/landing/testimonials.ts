import type { Locale } from "@/lib/client/locale";

export type LocalizedText = {
  id: string;
  en: string;
};

export type TestimonialEntry = {
  id: string;
  slot: "founders-hero" | "founder-akhdan" | "parfum" | "token-ai" | "tiramisu";
  name: string;
  initials: string;
  role: LocalizedText;
  headline?: LocalizedText;
  quote: LocalizedText;
  tags: LocalizedText[];
  rating: number;
  avatarBg: string;
  avatarText: string;
};

/**
 * Daftar 5 testimoni utama untuk section "Apa kata mereka" di landing page.
 * Tinggal ganti `name`, `initials`, `role`, `headline`, dan `quote` dengan kutipan asli
 * dari founder dan teman-teman pelaku usaha (Parfum, Token AI, Tiramisu Cake).
 */
export const LANDING_TESTIMONIALS: Record<TestimonialEntry["slot"], TestimonialEntry> = {
  "founders-hero": {
    id: "founders-joint",
    slot: "founders-hero",
    name: "Denny & Akhdan",
    initials: "DA",
    role: {
      id: "Co-Founders · Ngebisnisyuk!",
      en: "Co-Founders · Ngebisnisyuk!",
    },
    headline: {
      id: "Kami bangun Ngebisnisyuk! agar mulai bisnis tidak lagi sekadar menebak-nebak.",
      en: "We built Ngebisnisyuk! so starting a business no longer relies on guesswork.",
    },
    quote: {
      id: "Banyak usaha bagus berhenti di tengah jalan bukan karena produknya kurang, tapi karena salah baca persaingan lokasi atau margin yang tergerus biaya tersembunyi. Di sini semua angka dihitung transparan sebelum modal keluar.",
      en: "Many promising ventures stall not because of the product, but because of misjudged local competition or hidden cost erosion. Here every number is computed transparently before capital is spent.",
    },
    tags: [
      { id: "Visi Founder", en: "Founder Vision" },
      { id: "Offline & Online", en: "Offline & Online" },
    ],
    rating: 5,
    avatarBg: "var(--chart-2)",
    avatarText: "#05080F",
  },

  "founder-akhdan": {
    id: "founder-akhdan",
    slot: "founder-akhdan",
    name: "Akhdan",
    initials: "AK",
    role: {
      id: "Co-Founder · Ngebisnisyuk!",
      en: "Co-Founder · Ngebisnisyuk!",
    },
    quote: {
      id: "Fitur Asisten AI-nya jadi teman diskusi paling praktis buat menyusun strategi bisnis. Tinggal tanya dari hasil analisis kita, langsung keluar langkah diferensiasi, promosi, sampai rencana aksi 30 hari yang siap dijalankan.",
      en: "The AI Assistant is the most practical sparring partner for shaping business strategy. Ask directly from your analysis results and it maps out positioning, promotions, and an actionable 30-day plan.",
    },
    tags: [{ id: "Asisten AI", en: "AI Assistant" }],
    rating: 5,
    avatarBg: "var(--chart-1)",
    avatarText: "#FFFFFF",
  },

  parfum: {
    id: "friend-parfum",
    slot: "parfum",
    name: "Pemilik Usaha Parfum",
    initials: "PF",
    role: {
      id: "Usaha Parfum Lokal · Mode Online",
      en: "Local Perfume Brand · Online Mode",
    },
    headline: {
      id: "Harga jual & margin bersih ketahuan sebelum stok botol",
      en: "Selling price & net margin verified before stocking bottles",
    },
    quote: {
      id: "Biasanya pusing hitung potongan admin Shopee, iklan, sama biaya bubble wrap botol kaca. Pakai simulasi online di sini langsung kelihatan harga aman dan target order harian biar balik modal.",
      en: "Calculating Shopee admin fees, ads, and glass-bottle packaging used to be a headache. The online simulator immediately showed our safe price and daily orders needed to break even.",
    },
    tags: [
      { id: "Riset Niche Parfum", en: "Perfume Niche" },
      { id: "Simulasi Margin", en: "Margin Simulator" },
    ],
    rating: 5,
    avatarBg: "var(--chart-1)",
    avatarText: "#FFFFFF",
  },

  "token-ai": {
    id: "friend-token-ai",
    slot: "token-ai",
    name: "Pemilik Usaha Token AI",
    initials: "AI",
    role: {
      id: "Usaha Token AI · Produk Digital",
      en: "AI Token Business · Digital Product",
    },
    headline: {
      id: "Mode custom bantu atur struktur harga produk digital",
      en: "Custom mode clarifies pricing for digital products",
    },
    quote: {
      id: "Untuk produk non-fisik seperti layanan token AI, fitur produk custom dan simulasi biaya iklan per order bikin struktur harga paket jauh lebih terukur sebelum promo jalan.",
      en: "For digital offerings like AI token packages, custom product mode and ad-cost simulation made our pricing tiers much sharper before launching promos.",
    },
    tags: [
      { id: "Produk Custom", en: "Custom Product" },
      { id: "Strategi Harga", en: "Pricing Strategy" },
    ],
    rating: 5,
    avatarBg: "var(--chart-2)",
    avatarText: "#05080F",
  },

  tiramisu: {
    id: "friend-tiramisu",
    slot: "tiramisu",
    name: "Pemilik Usaha Tiramisu Cake",
    initials: "TC",
    role: {
      id: "Usaha Tiramisu Cake · F&B",
      en: "Tiramisu Cake Business · F&B",
    },
    quote: {
      id: "Dari cek kompetitor dessert sekitar, hitung modal bahan & BEP per loyang, sampai checklist izin NIB OSS-RBA, PIRT, dan Halal langsung tersusun rapi. Enak banget buat evaluasi sebelum produksi rutin.",
      en: "From checking nearby dessert competitors and calculating per-tray COGS & break-even, to an auto-organized NIB, PIRT, and Halal permit checklist. Super helpful before scaling production.",
    },
    tags: [
      { id: "Checklist Izin F&B", en: "F&B Permit Checklist" },
      { id: "Hitung BEP", en: "BEP Calculator" },
    ],
    rating: 5,
    avatarBg: "var(--chart-3)",
    avatarText: "#FFFFFF",
  },
};

export function pickText(text: LocalizedText, locale: Locale): string {
  return locale === "en" ? text.en : text.id;
}
