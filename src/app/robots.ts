import type { MetadataRoute } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://ngebisnisyuk.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/masuk", "/daftar", "/privasi", "/ketentuan"],
        disallow: ["/api/", "/dashboard", "/laporan/"],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
