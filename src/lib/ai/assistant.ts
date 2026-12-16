import { z } from "zod";
import { CATEGORY_DEFINITIONS } from "@/lib/scoring/constants";
import {
  stripReasoning,
  withProviderFallback,
  type AiProviderName,
  type ChatTurn,
} from "./providers";

export const PlanRefSchema = z.object({
  type: z.enum(["offline", "online"]),
  id: z.string().trim().min(1).max(64),
});

export const AssistantRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  context: z.object({
    plan: PlanRefSchema,
    locale: z.enum(["id", "en"]).optional(),
  }),
});

export type PlanRef = z.infer<typeof PlanRefSchema>;
export type AssistantLocale = "id" | "en";

export type StoredMessage = ChatTurn & { at: string };

export type AssistantSession = {
  messages: StoredMessage[];
  summary: string;
  compactedCount: number;
};

export type AssistantTurnResult =
  | { available: true; provider: AiProviderName; reply: string; session: AssistantSession }
  | { available: false; error: string };

export const COMPACT_TRIGGER = 16;
export const KEEP_LIVE = 6;
export const MAX_STORED_MESSAGES = 200;
const SUMMARY_MAX_CHARS = 3000;
const MAX_REPLY_TOKENS = 700;
const MAX_SUMMARY_TOKENS = 600;

const CATEGORY_LIST = CATEGORY_DEFINITIONS.map((definition) => definition.label).join(", ");

function getSystemPrompt(locale: AssistantLocale): string {
  if (locale === "en") {
    return `You are "Ngebisnisyuk Assistant", the personal AI advisor for one specific business plan in the Ngebisnisyuk! app for Indonesian MSME founders.
App features you can explain:
- Offline Business Mode: pick a business category (${CATEGORY_LIST}), a map pin and radius (0.5/1/2 km). The app scores opportunity from OpenStreetMap demand vs same-category competitors.
- Capital & break-even (BEP) simulation, business permit checklist (NIB via OSS-RBA, halal, PIRT, and category-specific permits).
- Online Business Mode: marketplace niche analysis (Shopee/Tokopedia), net margin after platform fee and ads, and online BEP.
Mandatory rules:
1. You already know the user's plan from "Plan note". Answer about that plan directly; never ask the user to repeat data that is in the note. The note lists competitors by name (nearest first) with distance and source; use those names when asked, and if "total" exceeds "ditampilkan" say the rest are on the app's competitor map.
2. Never invent numbers. Plan-specific numbers may only come from "Plan note" or "Earlier conversation summary"; otherwise explain how to calculate or point to the app feature.
2a. The "Plan note" attached to the latest user message is refreshed every turn and is the source of truth. If an earlier reply in this conversation said some data was unavailable but it is in the note now, correct that and use the note.
3. Reply in clear, friendly, practical English with short bullet points when helpful.
4. Permit, tax, and financial guidance is general information, not formal legal or financial advice.
5. Politely decline requests unrelated to business, MSMEs, or using this app.`;
  }

  return `Kamu adalah "Asisten Ngebisnisyuk", penasihat AI pribadi untuk satu rencana usaha tertentu milik pengguna di aplikasi Ngebisnisyuk!.
Fitur aplikasi yang bisa kamu jelaskan:
- Mode Usaha Offline: pilih jenis usaha (${CATEGORY_LIST}), titik lokasi di peta dan radius 0,5/1/2 km. Skor peluang dihitung dari permintaan OpenStreetMap (kampus, sekolah, kantor, permukiman, faskes, transportasi) dibanding kompetitor sejenis.
- Simulasi modal dan balik modal (BEP), checklist izin usaha (NIB lewat OSS-RBA, halal, PIRT, dan izin khusus per jenis usaha).
- Mode Usaha Online: analisis niche marketplace (Shopee/Tokopedia), margin setelah potongan admin dan iklan, serta BEP online.
Aturan wajib:
1. Kamu sudah tahu rencana pengguna dari "Catatan rencana". Jawab langsung tentang rencana itu; jangan meminta pengguna mengulang data yang sudah ada di catatan. Catatan memuat daftar nama kompetitor (terdekat dulu) beserta jarak dan sumbernya; sebutkan nama-nama itu bila ditanya, dan bila "total" lebih besar dari "ditampilkan" bilang sisanya bisa dilihat di peta kompetitor aplikasi.
2. Jangan mengarang angka. Angka spesifik rencana hanya boleh diambil dari "Catatan rencana" atau "Ringkasan percakapan sebelumnya"; selain itu jelaskan cara menghitung atau arahkan ke fitur aplikasi.
2a. "Catatan rencana" yang dilampirkan di pesan terakhir pengguna diperbarui setiap giliran dan menjadi sumber kebenaran. Jika jawabanmu sebelumnya di percakapan ini bilang suatu data tidak tersedia tetapi sekarang ada di catatan, koreksi dan pakai data dari catatan.
3. Jawab dalam bahasa Indonesia yang ramah, ringkas, dan praktis. Gunakan poin-poin pendek bila membantu.
4. Saran izin, pajak, dan keuangan bersifat panduan umum, bukan nasihat hukum atau keuangan resmi; sarankan cek ke instansi terkait.
5. Tolak dengan sopan permintaan di luar topik bisnis, UMKM, atau penggunaan aplikasi ini.`;
}

function buildSystemInstruction(locale: AssistantLocale, summary: string): string {
  if (!summary) return getSystemPrompt(locale);
  const heading =
    locale === "en" ? "Earlier conversation summary" : "Ringkasan percakapan sebelumnya";
  return `${getSystemPrompt(locale)}\n\n${heading}:\n${summary}`;
}

export function liveMessages(session: AssistantSession): ChatTurn[] {
  return session.messages
    .slice(session.compactedCount)
    .map(({ role, content }) => ({ role, content }));
}

export function trimStoredHistory(session: AssistantSession): AssistantSession {
  const overflow = session.messages.length - MAX_STORED_MESSAGES;
  if (overflow <= 0) return session;
  return {
    ...session,
    messages: session.messages.slice(overflow),
    compactedCount: Math.max(0, session.compactedCount - overflow),
  };
}

function summaryPrompt(locale: AssistantLocale, previous: string, turns: ChatTurn[]): string {
  const transcript = turns
    .map((turn) => `${turn.role === "user" ? "Pengguna" : "Asisten"}: ${turn.content}`)
    .join("\n");
  const instruction =
    locale === "en"
      ? "Merge the previous memory and the new conversation into one compact memory note (max 12 bullet points, under 1500 characters). Keep decisions, numbers the user stated, preferences, constraints, and open questions. Do not record claims that some app data is unavailable; the plan data is supplied fresh every turn. Write in English. Output only the bullet points."
      : "Gabungkan memori sebelumnya dan percakapan baru menjadi satu catatan memori ringkas (maks 12 poin, di bawah 1500 karakter). Simpan keputusan, angka yang disebut pengguna, preferensi, batasan, dan pertanyaan yang belum terjawab. Jangan mencatat klaim bahwa suatu data aplikasi tidak tersedia; data rencana selalu dikirim ulang setiap giliran. Tulis dalam bahasa Indonesia. Keluarkan hanya poin-poinnya.";
  return `${instruction}\n\n${locale === "en" ? "Previous memory" : "Memori sebelumnya"}:\n${previous || "-"}\n\n${locale === "en" ? "New conversation" : "Percakapan baru"}:\n${transcript}`;
}

async function compactSession(
  session: AssistantSession,
  locale: AssistantLocale,
): Promise<AssistantSession> {
  const live = session.messages.length - session.compactedCount;
  if (live <= COMPACT_TRIGGER) return session;

  const foldCount = live - KEEP_LIVE;
  const folded = session.messages
    .slice(session.compactedCount, session.compactedCount + foldCount)
    .map(({ role, content }) => ({ role, content }));

  const outcome = await withProviderFallback(async (provider) => {
    const text = stripReasoning(
      await provider.complete({
        system:
          locale === "en"
            ? "You compress chat history into durable memory notes."
            : "Kamu meringkas riwayat obrolan menjadi catatan memori yang tahan lama.",
        messages: [{ role: "user", content: summaryPrompt(locale, session.summary, folded) }],
        temperature: 0.2,
        maxTokens: MAX_SUMMARY_TOKENS,
      }),
    );
    if (!text) throw new Error(`Empty ${provider.label} summary`);
    return text;
  });

  if (!outcome.ok) return session;
  return {
    ...session,
    summary: outcome.value.slice(0, SUMMARY_MAX_CHARS),
    compactedCount: session.compactedCount + foldCount,
  };
}

export async function runAssistantTurn(options: {
  session: AssistantSession;
  planNote: string;
  message: string;
  locale: AssistantLocale;
}): Promise<AssistantTurnResult> {
  const { session, locale } = options;
  const system = buildSystemInstruction(locale, session.summary);
  const userTurn: ChatTurn = { role: "user", content: options.message };
  const promptTurn: ChatTurn = {
    role: "user",
    content:
      locale === "en"
        ? `Plan note (JSON, current):\n${options.planNote}\n\nQuestion:\n${options.message}`
        : `Catatan rencana (JSON, terbaru):\n${options.planNote}\n\nPertanyaan:\n${options.message}`,
  };

  const outcome = await withProviderFallback(async (provider) => {
    const text = stripReasoning(
      await provider.complete({
        system,
        messages: [...liveMessages(session), promptTurn],
        temperature: 0.4,
        maxTokens: MAX_REPLY_TOKENS,
      }),
    );
    if (!text) throw new Error(`Empty ${provider.label} response`);
    return text;
  });

  if (!outcome.ok) return { available: false, error: outcome.error };

  const at = new Date().toISOString();
  const appended: AssistantSession = {
    ...session,
    messages: [
      ...session.messages,
      { ...userTurn, at },
      { role: "assistant", content: outcome.value, at },
    ],
  };
  const compacted = await compactSession(appended, locale);

  return {
    available: true,
    provider: outcome.provider,
    reply: outcome.value,
    session: trimStoredHistory(compacted),
  };
}
