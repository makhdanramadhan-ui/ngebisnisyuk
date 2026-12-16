import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";

export type AiProviderName = "groq" | "gemini";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type CompletionRequest = {
  system: string;
  messages: ChatTurn[];
  temperature: number;
  maxTokens: number;
  json?: boolean;
};

export type AiProvider = {
  name: AiProviderName;
  label: string;
  complete: (request: CompletionRequest) => Promise<string>;
};

export type FallbackOutcome<T> =
  { ok: true; provider: AiProviderName; value: T } | { ok: false; error: string };

const DEFAULT_GROQ_MODEL = "qwen/qwen3.8-27b";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

function groqProvider(apiKey: string, label: string): AiProvider {
  return {
    name: "groq",
    label,
    async complete({ system, messages, temperature, maxTokens, json }) {
      const client = new Groq({ apiKey });
      const completion = await client.chat.completions.create({
        model: process.env.GROQ_MODEL ?? DEFAULT_GROQ_MODEL,
        temperature,
        max_tokens: maxTokens,
        ...(json ? { response_format: { type: "json_object" as const } } : {}),
        messages: [{ role: "system", content: system }, ...messages],
      });
      return completion.choices[0]?.message?.content ?? "";
    },
  };
}

function geminiProvider(apiKey: string, label: string): AiProvider {
  return {
    name: "gemini",
    label,
    async complete({ system, messages, temperature, maxTokens, json }) {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL,
        contents: messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }],
        })),
        config: {
          systemInstruction: system,
          temperature,
          maxOutputTokens: maxTokens,
          ...(json ? { responseMimeType: "application/json" } : {}),
        },
      });
      return response.text ?? "";
    },
  };
}

export function configuredProviders(): AiProvider[] {
  const candidates: Array<[string | undefined, (key: string) => AiProvider]> = [
    [process.env.GROQ_API_KEY, (key) => groqProvider(key, "groq")],
    [process.env.GEMINI_API_KEY, (key) => geminiProvider(key, "gemini")],
    [process.env.GROQ_API_KEY_FALLBACK, (key) => groqProvider(key, "groq-fallback")],
    [process.env.GEMINI_API_KEY_FALLBACK, (key) => geminiProvider(key, "gemini-fallback")],
  ];
  return candidates.flatMap(([key, build]) => (key?.trim() ? [build(key.trim())] : []));
}

export function stripReasoning(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

export async function withProviderFallback<T>(
  task: (provider: AiProvider) => Promise<T>,
): Promise<FallbackOutcome<T>> {
  const providers = configuredProviders();
  if (providers.length === 0) {
    return { ok: false, error: "No AI provider API key configured" };
  }

  const errors: string[] = [];
  for (const provider of providers) {
    try {
      return { ok: true, provider: provider.name, value: await task(provider) };
    } catch (error) {
      errors.push(`${provider.label}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { ok: false, error: errors.join("; ") };
}
