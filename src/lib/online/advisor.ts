import {
  AiAdviceSchema,
  type AdviceLocale,
  type AiAdvice,
  type AiAdvisorResult,
} from "@/lib/ai/advisor";
import { stripReasoning, withProviderFallback } from "@/lib/ai/providers";
import type { OnlineAnalysisResult, OnlineBepResult } from "./types";

function getOnlineSystemPrompt(locale: AdviceLocale): string {
  if (locale === "en") {
    return `You are an Indonesian e-commerce & MSME business consultant.
Explain the online business opportunity analysis (Shopee/Tokopedia) in concise, concrete English.
Mandatory rules:
1. ONLY use numbers present in the input JSON (score, netMarginPerUnit, netMarginPct, marketplaceFeePct, plannedPrice, priceStats, competitor count, and bep numbers if provided). Never invent new numbers.
2. Provide concrete differentiation strategies for an online store (bundling, short video content, price positioning, ad/packing efficiency).
3. Include a grounded 30-day execution plan ("rencana30Hari") with 4 weekly milestones ("Week 1" to "Week 4") tied to the pricing, margin, competitors, and BEP targets in the JSON.
4. Reply ONLY with valid JSON without markdown or extra text:
{"kelebihan": ["..."], "risiko": ["..."], "strategi": ["..."], "rencana30Hari": [{"minggu": "Week 1", "fokus": "...", "target": "...", "langkah": ["...", "..."]}]}
Each kelebihan/risiko/strategi array should have 2-4 concise bullets.`;
  }

  return `Kamu adalah konsultan bisnis e-commerce & UMKM Indonesia.
Tugasmu menjelaskan hasil analisis peluang usaha online (Shopee/Tokopedia) dalam bahasa Indonesia yang ringkas, konkret, dan langsung bisa dipraktikkan.
Aturan wajib:
1. HANYA gunakan angka yang ada di JSON input (skor, margin_bersih_per_unit, margin_bersih_pct, potongan_admin_pct, harga_rencana, harga_median_pasar, jumlah_kompetitor, serta angka simulasi_bep jika tersedia). Jangan pernah mengarang angka baru.
2. Berikan strategi diferensiasi konkret untuk toko online (misal: bundling, konten video, positioning harga, efisiensi iklan/packing).
3. Sertakan rencana aksi 30 hari ("rencana30Hari") berisi 4 tonggak mingguan ("Minggu 1" s.d. "Minggu 4") yang terhubung langsung ke harga, margin, kompetitor, dan target BEP di JSON.
4. Jawab HANYA dengan JSON valid tanpa markdown atau teks tambahan sesuai skema:
{"kelebihan": ["..."], "risiko": ["..."], "strategi": ["..."], "rencana30Hari": [{"minggu": "Minggu 1", "fokus": "...", "target": "...", "langkah": ["...", "..."]}]}
Masing-masing kelebihan/risiko/strategi berisi 2-4 poin singkat.`;
}

function parseAdvice(rawText: string, locale: AdviceLocale): AiAdvice {
  const trimmed = rawText.trim();
  const jsonText = trimmed.startsWith("```")
    ? trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
    : trimmed;
  const validated = AiAdviceSchema.parse(JSON.parse(jsonText));
  return { ...validated, locale };
}

export async function generateOnlineBusinessAdvice(
  analysis: OnlineAnalysisResult,
  bep?: OnlineBepResult | null,
  locale: AdviceLocale = "id",
): Promise<AiAdvisorResult> {
  const payload = {
    ide_usaha: analysis.businessIdea,
    niche: analysis.nicheLabel,
    platform: analysis.platform,
    sumber_data: analysis.dataSource,
    skor_peluang_online: analysis.score,
    status_peluang: analysis.label,
    harga_rencana: analysis.plannedPrice,
    hpp_per_unit: analysis.hppPerUnit,
    biaya_packing: analysis.packingCostPerUnit,
    potongan_admin_pct: analysis.marketplaceFeePct,
    biaya_iklan_pct: analysis.adsPct,
    margin_bersih_per_unit: analysis.netMarginPerUnit,
    margin_bersih_pct: analysis.netMarginPct,
    harga_pasar: analysis.priceStats,
    jumlah_kompetitor: analysis.competitors.length,
    ...(bep ? { simulasi_bep: bep } : {}),
  };

  const payloadJson = JSON.stringify(payload);
  const systemPrompt = getOnlineSystemPrompt(locale);

  const outcome = await withProviderFallback(async (provider) => {
    const text = stripReasoning(
      await provider.complete({
        system: systemPrompt,
        messages: [{ role: "user", content: payloadJson }],
        temperature: 0.3,
        maxTokens: 1800,
        json: true,
      }),
    );
    if (!text) throw new Error(`Empty ${provider.label} response`);
    return parseAdvice(text, locale);
  });

  if (!outcome.ok) {
    return {
      available: false,
      provider: null,
      advice: null,
      error: `AI unavailable (${outcome.error})`,
    };
  }
  return { available: true, provider: outcome.provider, advice: outcome.value };
}
