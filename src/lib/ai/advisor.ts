import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import { z } from "zod";
import type { BreakEvenResult } from "@/lib/finance/breakEven";
import { BreakEvenInputSchema } from "@/lib/finance/breakEven";
import type { ConfidenceLevel, ScoringResult } from "@/lib/scoring";

export const AdviceLocaleSchema = z.enum(["id", "en"]);
export type AdviceLocale = z.infer<typeof AdviceLocaleSchema>;

export const AdviceBodySchema = z
  .object({
    jenis: z.string().trim().max(100).optional(),
    modal: z.number().nonnegative().optional(),
    target: z.string().trim().max(100).optional(),
    simulasi: BreakEvenInputSchema.optional(),
    locale: AdviceLocaleSchema.optional(),
  })
  .optional();

export const ActionWeekSchema = z.object({
  minggu: z.string().min(1),
  fokus: z.string().min(1),
  target: z.string().min(1),
  langkah: z.array(z.string().min(1)).min(1).max(4),
});

export const AiAdviceSchema = z.object({
  kelebihan: z.array(z.string().min(1)).min(1).max(6),
  risiko: z.array(z.string().min(1)).min(1).max(6),
  strategi: z.array(z.string().min(1)).min(1).max(6),
  rencana30Hari: z.array(ActionWeekSchema).min(1).max(4).optional(),
  locale: AdviceLocaleSchema.optional(),
});

export type ActionWeekPlan = z.infer<typeof ActionWeekSchema>;
export type AiAdvice = z.infer<typeof AiAdviceSchema>;

export type BusinessPlanInput = {
  jenis?: string;
  modal?: number;
  target?: string;
};

export type AiInputPayload = {
  lokasi: string;
  radius_km: number;
  keyakinan_data: ConfidenceLevel;
  rencana_user: BusinessPlanInput;
  simulasi?: BreakEvenResult;
  kategori: Array<{
    nama: string;
    skor: number | null;
    permintaan: number;
    persaingan: number;
    jumlah_kompetitor: number;
    kepadatan_per_km2: number;
  }>;
};

export type AiAdvisorResult =
  | {
      available: true;
      provider: "groq" | "gemini";
      advice: AiAdvice;
    }
  | {
      available: false;
      provider: null;
      advice: null;
      error: string;
    };

function getSystemPrompt(locale: AdviceLocale): string {
  if (locale === "en") {
    return `You are an Indonesian MSME business consultant.
Explain the location analysis results in clear, concise, concrete English.
Mandatory rules:
1. ONLY use numbers present in the input JSON (scores, demand, supply, competitor counts, density_per_km2, radius_km, and all numbers in simulasi if provided). Never invent new numbers.
2. If simulasi is provided, accurately cite break-even numbers (omzetBulanan, labaBersihBulanan, bepBulan, unitImpasPerBulan, status).
3. Include a grounded 30-day execution plan ("rencana30Hari") with 4 weekly milestones ("Week 1" to "Week 4") tied directly to the location, competitors, permits, and break-even targets in the JSON.
4. Reply ONLY with valid JSON without markdown or extra text matching:
{"kelebihan": ["..."], "risiko": ["..."], "strategi": ["..."], "rencana30Hari": [{"minggu": "Week 1", "fokus": "...", "target": "...", "langkah": ["...", "..."]}]}
Each array kelebihan/risiko/strategi should have 2-4 concise bullets.`;
  }

  return `Kamu adalah konsultan bisnis UMKM di Indonesia.
Tugasmu menjelaskan hasil analisis lokasi dalam bahasa Indonesia yang ringkas, jelas, dan konkret.
Aturan wajib:
1. HANYA gunakan angka yang ada di JSON input (skor, permintaan, persaingan, jumlah_kompetitor, kepadatan_per_km2, radius_km, serta seluruh angka pada objek simulasi jika tersedia). Jangan pernah mengarang angka baru.
2. Jika objek simulasi tersedia, sebutkan angka hasil simulasi balik modal (seperti omzetBulanan, labaBersihBulanan, bepBulan, unitImpasPerBulan, status) secara akurat dalam penjelasanmu.
3. Sertakan rencana aksi 30 hari ("rencana30Hari") berisi 4 tonggak mingguan ("Minggu 1" s.d. "Minggu 4") yang terhubung langsung ke lokasi, kompetitor, perizinan, dan target BEP di JSON.
4. Jawab HANYA dengan JSON valid tanpa markdown atau teks tambahan, sesuai skema:
{"kelebihan": ["..."], "risiko": ["..."], "strategi": ["..."], "rencana30Hari": [{"minggu": "Minggu 1", "fokus": "...", "target": "...", "langkah": ["...", "..."]}]}
Masing-masing kelebihan/risiko/strategi berisi 2-4 poin singkat.`;
}

export function buildAiPayload(
  address: string | null,
  scores: ScoringResult,
  businessPlan?: BusinessPlanInput | null,
  simulasi?: BreakEvenResult,
): AiInputPayload {
  return {
    lokasi: address || `${scores.point.lat.toFixed(4)}, ${scores.point.lng.toFixed(4)}`,
    radius_km: scores.radiusKm,
    keyakinan_data: scores.confidence.level,
    rencana_user: businessPlan ?? {},
    ...(simulasi ? { simulasi } : {}),
    kategori: scores.categories.map((c) => ({
      nama: c.name,
      skor: c.score,
      permintaan: Number(c.demand.toFixed(2)),
      persaingan: Number(c.supply.toFixed(2)),
      jumlah_kompetitor: c.competitorCount,
      kepadatan_per_km2: Number(c.densityPerKm2.toFixed(2)),
    })),
  };
}

function parseAndValidateAdvice(rawText: string): AiAdvice {
  const trimmed = rawText.trim();
  const jsonText = trimmed.startsWith("```")
    ? trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
    : trimmed;
  const parsed: unknown = JSON.parse(jsonText);
  return AiAdviceSchema.parse(parsed);
}

async function callGroqOnce(userContent: string, locale: AdviceLocale): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY not configured");
  }

  const client = new Groq({ apiKey });
  const model = process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.3,
    max_tokens: 1100,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: getSystemPrompt(locale) },
      { role: "user", content: userContent },
    ],
  });

  const text = completion.choices[0]?.message?.content;
  if (!text) {
    throw new Error("Empty Groq response");
  }
  return text;
}

async function callGeminiOnce(userContent: string, locale: AdviceLocale): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not configured");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

  const response = await ai.models.generateContent({
    model,
    contents: `${getSystemPrompt(locale)}\n\nData analisis:\n${userContent}`,
    config: {
      temperature: 0.3,
      maxOutputTokens: 1800,
      responseMimeType: "application/json",
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Empty Gemini response");
  }
  return text;
}

async function tryProviderWithRetry(
  caller: (prompt: string, locale: AdviceLocale) => Promise<string>,
  payloadJson: string,
  locale: AdviceLocale,
): Promise<AiAdvice> {
  const firstRaw = await caller(payloadJson, locale);
  try {
    return parseAndValidateAdvice(firstRaw);
  } catch {
    const retryPrompt = `${payloadJson}\n\nPrevious output did not match the required JSON schema. Return valid JSON with keys kelebihan, risiko, strategi (non-empty string arrays) and optional rencana30Hari.`;
    const secondRaw = await caller(retryPrompt, locale);
    return parseAndValidateAdvice(secondRaw);
  }
}

export async function generateBusinessAdvice(
  payload: AiInputPayload,
  locale: AdviceLocale = "id",
): Promise<AiAdvisorResult> {
  const payloadJson = JSON.stringify(payload);
  const errors: string[] = [];

  if (process.env.GROQ_API_KEY) {
    try {
      const advice = await tryProviderWithRetry(callGroqOnce, payloadJson, locale);
      return { available: true, provider: "groq", advice };
    } catch (error) {
      errors.push(`Groq: ${error instanceof Error ? error.message : String(error)}`);
    }
  } else {
    errors.push("Groq: GROQ_API_KEY not configured");
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const advice = await tryProviderWithRetry(callGeminiOnce, payloadJson, locale);
      return { available: true, provider: "gemini", advice };
    } catch (error) {
      errors.push(`Gemini: ${error instanceof Error ? error.message : String(error)}`);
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
