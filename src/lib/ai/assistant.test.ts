import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BUSINESS_CATEGORIES, scoreLocation } from "@/lib/scoring";
import { AssistantBodySchema, buildReportContext, generateAssistantReply } from "./assistant";

const mockGroqCreate = vi.fn();
const mockGeminiGenerate = vi.fn();

vi.mock("groq-sdk", () => ({
  default: class MockGroq {
    chat = { completions: { create: mockGroqCreate } };
  },
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = { generateContent: mockGeminiGenerate };
  },
}));

const question = [{ role: "user" as const, content: "Apa itu BEP?" }];

describe("AssistantBodySchema", () => {
  it("requires the conversation to end with a user message", () => {
    const result = AssistantBodySchema.safeParse({
      messages: [...question, { role: "assistant", content: "BEP adalah titik impas." }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects conversations longer than the history cap", () => {
    const messages = Array.from({ length: 13 }, () => question[0]);
    expect(AssistantBodySchema.safeParse({ messages }).success).toBe(false);
  });
});

describe("generateAssistantReply", () => {
  const previousGroq = process.env.GROQ_API_KEY;
  const previousGemini = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GROQ_API_KEY = "mock-groq-key";
    process.env.GEMINI_API_KEY = "mock-gemini-key";
  });

  afterEach(() => {
    process.env.GROQ_API_KEY = previousGroq;
    process.env.GEMINI_API_KEY = previousGemini;
  });

  it("answers with Groq and strips reasoning blocks", async () => {
    mockGroqCreate.mockResolvedValueOnce({
      choices: [{ message: { content: "<think>hitung dulu</think>\nBEP adalah titik impas." } }],
    });

    const result = await generateAssistantReply(question, { page: "Beranda" });

    expect(result).toEqual({ available: true, provider: "groq", reply: "BEP adalah titik impas." });
    const sentMessages = mockGroqCreate.mock.calls[0]?.[0].messages;
    expect(sentMessages[0].role).toBe("system");
    expect(sentMessages[0].content).toContain("Halaman yang sedang dibuka pengguna: Beranda");
    expect(mockGeminiGenerate).not.toHaveBeenCalled();
  });

  it("falls back to Gemini with mapped roles when Groq fails", async () => {
    mockGroqCreate.mockRejectedValueOnce(new Error("429 rate limited"));
    mockGeminiGenerate.mockResolvedValueOnce({ text: "Jawaban dari Gemini." });

    const conversation = [
      { role: "user" as const, content: "Halo" },
      { role: "assistant" as const, content: "Halo juga" },
      { role: "user" as const, content: "Apa itu BEP?" },
    ];
    const result = await generateAssistantReply(conversation);

    expect(result).toEqual({ available: true, provider: "gemini", reply: "Jawaban dari Gemini." });
    const roles = mockGeminiGenerate.mock.calls[0]?.[0].contents.map(
      (content: { role: string }) => content.role,
    );
    expect(roles).toEqual(["user", "model", "user"]);
  });

  it("reports unavailability when every provider fails", async () => {
    mockGroqCreate.mockRejectedValueOnce(new Error("down"));
    mockGeminiGenerate.mockRejectedValueOnce(new Error("down"));

    const result = await generateAssistantReply(question);

    expect(result.available).toBe(false);
  });
});

describe("buildReportContext", () => {
  it("lists every category ordered by competitor count", () => {
    const point = { lat: -6.5978, lng: 106.8053 };
    const laundries = [1, 2, 3].map((id) => ({
      id: `node/${id}`,
      name: null,
      lat: point.lat + id * 0.0005,
      lng: point.lng,
      tags: { shop: "laundry" },
    }));
    const scores = scoreLocation({ point, radiusKm: 1, pois: laundries });

    const context = JSON.parse(buildReportContext("Bogor", scores));

    expect(context.kategori_urut_jumlah_kompetitor).toHaveLength(BUSINESS_CATEGORIES.length);
    expect(context.kategori_urut_jumlah_kompetitor[0]).toMatchObject({
      kategori: "Laundry",
      jumlah_kompetitor: 3,
    });
  });
});
