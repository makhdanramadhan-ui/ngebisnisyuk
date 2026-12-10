import type { MetadataRoute } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ngebisnisyuk.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/masuk`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/daftar`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/privasi`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/ketentuan`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
