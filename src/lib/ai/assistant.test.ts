import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AssistantRequestSchema,
  KEEP_LIVE,
  MAX_STORED_MESSAGES,
  runAssistantTurn,
  trimStoredHistory,
  type AssistantSession,
  type StoredMessage,
} from "./assistant";

const mockGroqCreate = vi.fn();
const mockGeminiGenerate = vi.fn();
const groqKeys: string[] = [];

vi.mock("groq-sdk", () => ({
  default: class MockGroq {
    chat = { completions: { create: mockGroqCreate } };
    constructor({ apiKey }: { apiKey: string }) {
      groqKeys.push(apiKey);
    }
  },
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = { generateContent: mockGeminiGenerate };
  },
}));

const ENV_KEYS = [
  "GROQ_API_KEY",
  "GEMINI_API_KEY",
  "GROQ_API_KEY_FALLBACK",
  "GEMINI_API_KEY_FALLBACK",
] as const;

const emptySession: AssistantSession = { messages: [], summary: "", compactedCount: 0 };
const planNote = JSON.stringify({ jenis_usaha: "Kafe / Kopi", skor: 26 });

function groqReply(content: string) {
  return { choices: [{ message: { content } }] };
}

function exchange(count: number): StoredMessage[] {
  return Array.from({ length: count }, (_, index) => ({
    role: index % 2 === 0 ? ("user" as const) : ("assistant" as const),
    content: `pesan ${index}`,
    at: "2026-12-16T00:00:00.000Z",
  }));
}

describe("AssistantRequestSchema", () => {
  it("requires the plan the conversation belongs to", () => {
    expect(AssistantRequestSchema.safeParse({ message: "Halo", context: {} }).success).toBe(false);
    expect(
      AssistantRequestSchema.safeParse({
        message: "Halo",
        context: { plan: { type: "offline", id: "abc" } },
      }).success,
    ).toBe(true);
  });
});

describe("runAssistantTurn", () => {
  const previous = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));

  beforeEach(() => {
    vi.clearAllMocks();
    groqKeys.length = 0;
    process.env.GROQ_API_KEY = "groq-primary";
    process.env.GEMINI_API_KEY = "gemini-primary";
    delete process.env.GROQ_API_KEY_FALLBACK;
    delete process.env.GEMINI_API_KEY_FALLBACK;
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });

  it("answers with the plan note and stored memory, then appends the exchange", async () => {
    mockGroqCreate.mockResolvedValueOnce(groqReply("<think>cek</think>\nSkor kafe Anda 26."));
    const session: AssistantSession = {
      messages: exchange(2),
      summary: "- Pengguna punya modal 20 juta",
      compactedCount: 0,
    };

    const result = await runAssistantTurn({
      session,
      planNote,
      message: "Berapa skor saya?",
      locale: "id",
    });

    expect(result.available && result.reply).toBe("Skor kafe Anda 26.");
    const sent = mockGroqCreate.mock.calls[0]?.[0].messages;
    expect(sent[0].content).toContain("Pengguna punya modal 20 juta");
    expect(sent.slice(1, 3).map((m: { content: string }) => m.content)).toEqual([
      "pesan 0",
      "pesan 1",
    ]);
    expect(sent[3].content).toContain(planNote);
    expect(sent[3].content).toContain("Berapa skor saya?");
    expect(result.available && result.session.messages.map((m) => m.content)).toEqual([
      "pesan 0",
      "pesan 1",
      "Berapa skor saya?",
      "Skor kafe Anda 26.",
    ]);
  });

  it("falls back to Gemini with mapped roles when Groq fails", async () => {
    mockGroqCreate.mockRejectedValueOnce(new Error("429 rate limited"));
    mockGeminiGenerate.mockResolvedValueOnce({ text: "Jawaban Gemini." });

    const result = await runAssistantTurn({
      session: { ...emptySession, messages: exchange(2) },
      planNote,
      message: "Lanjut",
      locale: "id",
    });

    expect(result.available && result.provider).toBe("gemini");
    const roles = mockGeminiGenerate.mock.calls[0]?.[0].contents.map(
      (content: { role: string }) => content.role,
    );
    expect(roles).toEqual(["user", "model", "user"]);
  });

  it("uses the backup Groq key after both primary providers fail", async () => {
    process.env.GROQ_API_KEY_FALLBACK = "groq-backup";
    mockGroqCreate
      .mockRejectedValueOnce(new Error("primary down"))
      .mockResolvedValueOnce(groqReply("Dari kunci cadangan."));
    mockGeminiGenerate.mockRejectedValueOnce(new Error("quota"));

    const result = await runAssistantTurn({
      session: emptySession,
      planNote,
      message: "Halo",
      locale: "id",
    });

    expect(result.available && result.reply).toBe("Dari kunci cadangan.");
    expect(groqKeys).toEqual(["groq-primary", "groq-backup"]);
  });

  it("reports unavailability and keeps nothing when every provider fails", async () => {
    mockGroqCreate.mockRejectedValueOnce(new Error("down"));
    mockGeminiGenerate.mockRejectedValueOnce(new Error("down"));

    const result = await runAssistantTurn({
      session: emptySession,
      planNote,
      message: "Halo",
      locale: "id",
    });

    expect(result.available).toBe(false);
  });

  it("compacts old turns into the summary once the live window overflows", async () => {
    mockGroqCreate
      .mockResolvedValueOnce(groqReply("Jawaban baru."))
      .mockResolvedValueOnce(groqReply("- Ringkasan memori baru"));

    const result = await runAssistantTurn({
      session: { messages: exchange(16), summary: "- lama", compactedCount: 0 },
      planNote,
      message: "Pertanyaan ke-9",
      locale: "id",
    });

    if (!result.available) throw new Error("expected reply");
    expect(result.session.messages).toHaveLength(18);
    expect(result.session.compactedCount).toBe(18 - KEEP_LIVE);
    expect(result.session.summary).toBe("- Ringkasan memori baru");
    const summaryPrompt = mockGroqCreate.mock.calls[1]?.[0].messages[1].content as string;
    expect(summaryPrompt).toContain("- lama");
    expect(summaryPrompt).toContain("pesan 0");
    expect(summaryPrompt).not.toContain("Jawaban baru.");
  });

  it("keeps turns live when summarisation fails so nothing is lost", async () => {
    mockGroqCreate
      .mockResolvedValueOnce(groqReply("Jawaban baru."))
      .mockRejectedValueOnce(new Error("summary failed"));
    mockGeminiGenerate.mockRejectedValueOnce(new Error("summary failed"));

    const result = await runAssistantTurn({
      session: { messages: exchange(16), summary: "", compactedCount: 0 },
      planNote,
      message: "Pertanyaan ke-9",
      locale: "id",
    });

    if (!result.available) throw new Error("expected reply");
    expect(result.session.compactedCount).toBe(0);
    expect(result.session.messages).toHaveLength(18);
  });
});

describe("trimStoredHistory", () => {
  it("drops the oldest compacted messages beyond the storage cap", () => {
    const session = trimStoredHistory({
      messages: exchange(MAX_STORED_MESSAGES + 4),
      summary: "- memori",
      compactedCount: MAX_STORED_MESSAGES - 2,
    });

    expect(session.messages).toHaveLength(MAX_STORED_MESSAGES);
    expect(session.messages[0]?.content).toBe("pesan 4");
    expect(session.compactedCount).toBe(MAX_STORED_MESSAGES - 6);
  });
});
