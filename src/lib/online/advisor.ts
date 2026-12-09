import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import { AiAdviceSchema, type AiAdvice, type AiAdvisorResult } from "@/lib/ai/advisor";
import type { OnlineAnalysisResult, OnlineBepResult } from "./types";

const ONLINE_SYSTEM_PROMPT = `Kamu adalah konsultan bisnis e-commerce & UMKM Indonesia.
Tugasmu menjelaskan hasil analisis peluang usaha online (Shopee/Tokopedia) dalam bahasa Indonesia yang ringkas, konkret, dan langsung bisa dipraktikkan.
Aturan wajib:
1. HANYA gunakan angka yang ada di JSON input (skor, margin_bersih_per_unit, margin_bersih_pct, potongan_admin_pct, harga_rencana, harga_median_pasar, jumlah_kompetitor, serta angka simulasi_bep jika tersedia). Jangan pernah mengarang angka baru.
2. Berikan strategi diferensiasi konkret untuk toko online (misal: bundling, konten video, positioning harga, efisiensi iklan/packing).
3. Jawab HANYA dengan JSON valid tanpa markdown atau teks tambahan sesuai skema:
{"kelebihan": ["..."], "risiko": ["..."], "strategi": ["..."]}
Masing-masing berisi 2-4 poin singkat.`;

function parseAdvice(rawText: string): AiAdvice {
  const trimmed = rawText.trim();
  const jsonText = trimmed.startsWith("```")
    ? trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
    : trimmed;
  return AiAdviceSchema.parse(JSON.parse(jsonText));
}

export async function generateOnlineBusinessAdvice(
  analysis: OnlineAnalysisResult,
  bep?: OnlineBepResult | null,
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
  const errors: string[] = [];

  if (process.env.GROQ_API_KEY) {
    try {
      const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
      const completion = await client.chat.completions.create({
        model: process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b",
        temperature: 0.3,
        max_tokens: 700,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: ONLINE_SYSTEM_PROMPT },
          { role: "user", content: payloadJson },
        ],
      });
      const text = completion.choices[0]?.message?.content;
      if (!text) throw new Error("Empty Groq response");
      return { available: true, provider: "groq", advice: parseAdvice(text) };
    } catch (err) {
      errors.push(`Groq: ${err instanceof Error ? err.message : String(err)}`);
    }
  } else {
    errors.push("Groq: GROQ_API_KEY not configured");
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
        contents: `${ONLINE_SYSTEM_PROMPT}\n\nData analisis:\n${payloadJson}`,
        config: {
          temperature: 0.3,
          maxOutputTokens: 1500,
          responseMimeType: "application/json",
        },
      });
      const text = response.text;
      if (!text) throw new Error("Empty Gemini response");
      return { available: true, provider: "gemini", advice: parseAdvice(text) };
    } catch (err) {
      errors.push(`Gemini: ${err instanceof Error ? err.message : String(err)}`);
    }
  } else {
    errors.push("Gemini: GEMINI_API_KEY not configured");
  }

  return {
    available: false,
    provider: null,
    advice: null,
    error: `AI unavailable (${errors.join("; ")})`,
  };
}
