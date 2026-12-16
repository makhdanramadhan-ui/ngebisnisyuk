import { z } from "zod";
import type { BreakEvenResult } from "@/lib/finance/breakEven";
import { BreakEvenInputSchema } from "@/lib/finance/breakEven";
import type { ConfidenceLevel, ScoringResult } from "@/lib/scoring";
import { stripReasoning, withProviderFallback, type AiProvider } from "./providers";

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

async function requestAdvice(
  provider: AiProvider,
  userContent: string,
  locale: AdviceLocale,
): Promise<AiAdvice> {
  const ask = async (content: string) => {
    const text = stripReasoning(
      await provider.complete({
        system: getSystemPrompt(locale),
        messages: [{ role: "user", content }],
        temperature: 0.3,
        maxTokens: 1800,
        json: true,
      }),
    );
    if (!text) throw new Error(`Empty ${provider.label} response`);
    return text;
  };

  const firstRaw = await ask(userContent);
  try {
    return parseAndValidateAdvice(firstRaw);
  } catch {
    const retryPrompt = `${userContent}\n\nPrevious output did not match the required JSON schema. Return valid JSON with keys kelebihan, risiko, strategi (non-empty string arrays) and optional rencana30Hari.`;
    return parseAndValidateAdvice(await ask(retryPrompt));
  }
}

export async function generateBusinessAdvice(
  payload: AiInputPayload,
  locale: AdviceLocale = "id",
): Promise<AiAdvisorResult> {
  const payloadJson = JSON.stringify(payload);
  const outcome = await withProviderFallback((provider) =>
    requestAdvice(provider, payloadJson, locale),
  );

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
