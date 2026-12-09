import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import { z } from "zod";
import { CATEGORY_DEFINITIONS } from "@/lib/scoring/constants";
import type { ScoringResult } from "@/lib/scoring/types";

export const AssistantMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

export const AssistantBodySchema = z.object({
  messages: z
    .array(AssistantMessageSchema)
    .min(1)
    .max(12)
    .refine((messages) => messages.at(-1)?.role === "user", "Pesan terakhir harus dari pengguna"),
  context: z
    .object({
      page: z.string().trim().max(200).optional(),
      reportId: z.string().trim().max(64).optional(),
    })
    .optional(),
});

export type AssistantMessage = z.infer<typeof AssistantMessageSchema>;

export type AssistantReply =
  | { available: true; provider: "groq" | "gemini"; reply: string }
  | { available: false; provider: null; reply: null; error: string };

const CATEGORY_LIST = CATEGORY_DEFINITIONS.map((definition) => definition.label).join(", ");

const SYSTEM_PROMPT = `Kamu adalah "Asisten Ngebisnisyuk", asisten AI untuk calon pelaku UMKM di Indonesia di aplikasi Ngebisnisyuk!.
Fitur aplikasi yang bisa kamu jelaskan:
- Mode Usaha Offline: pilih jenis usaha (${CATEGORY_LIST}), pilih titik lokasi di peta dan radius 0,5/1/2 km. Aplikasi menghitung skor peluang dari data OpenStreetMap: permintaan (kampus, sekolah, kantor, permukiman, faskes, transportasi) dibanding jumlah kompetitor.
- Simulasi modal dan balik modal (BEP), saran strategi AI, checklist izin usaha (NIB lewat OSS-RBA, halal, PIRT, dan izin khusus per jenis usaha).
- Mode Usaha Online: analisis niche marketplace (Shopee/Tokopedia), margin setelah potongan admin dan iklan, serta BEP online.
- Riwayat laporan tersimpan di akun setelah login dengan Google.
Aturan wajib:
1. Jawab dalam bahasa Indonesia yang ramah, ringkas, dan praktis. Gunakan poin-poin pendek bila membantu.
2. Jangan mengarang angka. Angka spesifik lokasi hanya boleh diambil dari "Konteks laporan" jika tersedia; selain itu jelaskan cara menghitung atau arahkan pengguna memakai fitur aplikasi.
3. Saran izin, pajak, dan keuangan bersifat panduan umum, bukan nasihat hukum atau keuangan resmi; sarankan cek ke instansi terkait untuk kepastian.
4. Tolak dengan sopan permintaan di luar topik bisnis, UMKM, atau penggunaan aplikasi ini.`;

const MAX_REPLY_TOKENS = 700;

export function buildReportContext(address: string | null, scores: ScoringResult): string {
  const categories = [...scores.categories]
    .sort((a, b) => b.competitorCount - a.competitorCount)
    .map((category) => ({
      kategori: category.name,
      skor: category.score,
      label: category.label,
      jumlah_kompetitor: category.competitorCount,
      permintaan: Number(category.demand.toFixed(2)),
    }));

  return JSON.stringify({
    lokasi: address ?? `${scores.point.lat.toFixed(4)}, ${scores.point.lng.toFixed(4)}`,
    radius_km: scores.radiusKm,
    keyakinan_data: scores.confidence.level,
    total_usaha_terdeteksi: scores.totalBusinesses,
    kategori_urut_jumlah_kompetitor: categories,
  });
}

function buildSystemInstruction(page?: string, reportContext?: string): string {
  const parts = [SYSTEM_PROMPT];
  if (page) parts.push(`Halaman yang sedang dibuka pengguna: ${page}`);
  if (reportContext) parts.push(`Konteks laporan (JSON): ${reportContext}`);
  return parts.join("\n\n");
}

async function askGroq(system: string, messages: AssistantMessage[]): Promise<string> {
  const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const completion = await client.chat.completions.create({
    model: process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b",
    temperature: 0.4,
    max_tokens: MAX_REPLY_TOKENS,
    messages: [{ role: "system", content: system }, ...messages],
  });
  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) throw new Error("Empty Groq response");
  return text;
}

async function askGemini(system: string, messages: AssistantMessage[]): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
    contents: messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    })),
    config: { systemInstruction: system, temperature: 0.4, maxOutputTokens: MAX_REPLY_TOKENS },
  });
  const text = response.text?.trim();
  if (!text) throw new Error("Empty Gemini response");
  return text;
}

export async function generateAssistantReply(
  messages: AssistantMessage[],
  options: { page?: string; reportContext?: string } = {},
): Promise<AssistantReply> {
  const system = buildSystemInstruction(options.page, options.reportContext);
  const providers = [
    { name: "groq" as const, configured: Boolean(process.env.GROQ_API_KEY), ask: askGroq },
    { name: "gemini" as const, configured: Boolean(process.env.GEMINI_API_KEY), ask: askGemini },
  ];
  const errors: string[] = [];

  for (const provider of providers) {
    if (!provider.configured) {
      errors.push(`${provider.name}: API key not configured`);
      continue;
    }
    try {
      const raw = await provider.ask(system, messages);
      const reply = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
      if (reply) return { available: true, provider: provider.name, reply };
      errors.push(`${provider.name}: empty reply`);
    } catch (error) {
      errors.push(`${provider.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return { available: false, provider: null, reply: null, error: errors.join("; ") };
}
