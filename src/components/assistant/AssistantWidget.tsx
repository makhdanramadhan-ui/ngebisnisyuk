"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Brain, Loader2, MessageCircle, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ApiClientError,
  askAssistant,
  fetchAssistantSession,
  resetAssistantSession,
  type AssistantChatMessage,
  type AssistantPlanRef,
  type AssistantSessionView,
} from "@/lib/client/api";
import { cn } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { AssistantMessageText } from "./AssistantMessageText";

const STARTER_QUESTIONS_BY_LOCALE = {
  id: [
    "Apa langkah pertama yang paling penting untuk rencana ini?",
    "Bagaimana peluang dan risiko lokasi atau niche saya?",
    "Berapa target penjualan agar cepat balik modal?",
    "Izin apa saja yang harus saya siapkan?",
  ],
  en: [
    "What is the most important first step for this plan?",
    "What are the opportunities and risks of my location or niche?",
    "What sales target gets me to break-even faster?",
    "Which permits should I prepare?",
  ],
};

type AssistantWidgetProps = {
  plan: AssistantPlanRef;
};

export function AssistantWidget({ plan }: AssistantWidgetProps) {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  const queryKey = ["assistant-session", plan.type, plan.id] as const;
  const sessionQuery = useQuery({
    queryKey,
    queryFn: () => fetchAssistantSession(plan),
    enabled: open,
    staleTime: Infinity,
    retry: false,
  });
  const messages = sessionQuery.data?.messages ?? [];
  const loadError =
    sessionQuery.error instanceof ApiClientError ? sessionQuery.error.message : null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, pending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function updateSession(
    update: (current: AssistantChatMessage[]) => AssistantChatMessage[],
    hasMemory?: boolean,
  ) {
    queryClient.setQueryData<AssistantSessionView>(queryKey, (current) =>
      current
        ? {
            ...current,
            messages: update(current.messages),
            hasMemory: hasMemory ?? current.hasMemory,
          }
        : current,
    );
  }

  function close() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending || !sessionQuery.data) return;

    updateSession((current) => [...current, { role: "user", content }]);
    setDraft("");
    setError(null);
    setPending(true);

    try {
      const { reply, hasMemory } = await askAssistant(content, plan);
      updateSession((current) => [...current, { role: "assistant", content: reply }], hasMemory);
    } catch (err) {
      updateSession((current) => current.slice(0, -1));
      setDraft(content);
      setError(
        err instanceof ApiClientError
          ? err.message
          : tx(
              locale,
              "Gagal menghubungi asisten. Periksa koneksi Anda.",
              "Failed to reach the assistant. Check your connection.",
            ),
      );
    } finally {
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(draft);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(draft);
    }
  }

  async function resetChat() {
    setError(null);
    try {
      await resetAssistantSession(plan);
      updateSession(() => [], false);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : tx(locale, "Gagal mereset percakapan.", "Failed to reset the conversation."),
      );
    }
    inputRef.current?.focus();
  }

  if (!open) {
    return (
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={tx(locale, "Buka Asisten AI Ngebisnisyuk", "Open Ngebisnisyuk AI Assistant")}
        className="no-print fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-accent pl-4 pr-5 text-sm font-medium text-white shadow-[0_12px_32px_rgba(82,102,235,0.45)] transition-transform [view-transition-name:assistant-widget] motion-safe:hover:scale-[1.03] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">
          {tx(locale, "Tanya Asisten AI", "Ask AI Assistant")}
        </span>
      </button>
    );
  }

  const planTitle = sessionQuery.data?.planTitle;
  const hasMemory = sessionQuery.data?.hasMemory ?? false;

  return (
    <section
      role="dialog"
      aria-label={tx(locale, "Asisten AI Ngebisnisyuk", "Ngebisnisyuk AI Assistant")}
      onKeyDown={(event) => event.key === "Escape" && close()}
      className="animate-pop-in no-print fixed inset-0 z-50 flex origin-bottom-right flex-col bg-surface [view-transition-name:assistant-widget] sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(620px,calc(100vh-40px))] sm:w-[400px] sm:rounded-3xl sm:border sm:border-line/12 sm:shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
    >
      <header className="flex items-center gap-3 border-b border-line/10 px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/20 text-accent-soft">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium text-strong">
            {tx(locale, "Asisten AI Ngebisnisyuk", "Ngebisnisyuk AI Assistant")}
          </h2>
          <p className="flex items-center gap-1 truncate text-xs text-muted">
            {hasMemory && (
              <Brain
                className="h-3 w-3 shrink-0 text-accent-soft"
                aria-label={tx(locale, "Memori percakapan aktif", "Conversation memory active")}
              />
            )}
            <span className="truncate">
              {planTitle
                ? tx(locale, `Sesi rencana: ${planTitle}`, `Plan session: ${planTitle}`)
                : tx(locale, "Memuat sesi rencana...", "Loading plan session...")}
            </span>
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => void resetChat()}
            disabled={pending}
            aria-label={tx(locale, "Mulai percakapan baru", "Start new conversation")}
            title={tx(locale, "Mulai percakapan baru", "Start new conversation")}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-line/10 hover:text-strong disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={close}
          aria-label={tx(locale, "Tutup asisten", "Close assistant")}
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-line/10 hover:text-strong"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
        aria-live="polite"
      >
        {sessionQuery.isLoading && (
          <div className="inline-flex items-center gap-2 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {tx(locale, "Memuat percakapan...", "Loading conversation...")}
          </div>
        )}

        {sessionQuery.isSuccess && messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              {tx(
                locale,
                "Halo! Saya sudah membaca catatan rencana ini: lokasi atau niche, skor, kompetitor, simulasi BEP, dan izinnya. Tanya apa saja, percakapan ini tersimpan untuk rencana ini.",
                "Hi! I have already read this plan's notes: location or niche, score, competitors, BEP simulation, and permits. Ask anything; this conversation is saved for this plan.",
              )}
            </p>
            <div className="flex flex-col gap-2">
              {STARTER_QUESTIONS_BY_LOCALE[locale].map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => void send(question)}
                  className="rounded-2xl border border-line/12 bg-raised px-3.5 py-2.5 text-left text-sm text-body hover:border-accent/60"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={cn(
              "animate-msg-in max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
              message.role === "user"
                ? "ml-auto whitespace-pre-wrap bg-accent text-white"
                : "bg-raised text-body",
            )}
          >
            {message.role === "user" ? (
              message.content
            ) : (
              <AssistantMessageText content={message.content} />
            )}
          </div>
        ))}

        {pending && (
          <div className="inline-flex items-center gap-2 rounded-2xl bg-raised px-3.5 py-2.5 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {tx(locale, "Asisten sedang mengetik...", "Assistant is typing...")}
          </div>
        )}

        {(error ?? loadError) && (
          <p
            role="alert"
            className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error ?? loadError}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-line/10 p-3">
        <div className="flex items-end gap-2">
          <label htmlFor="assistant-input" className="sr-only">
            {tx(locale, "Tulis pertanyaan", "Write a question")}
          </label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleInputKeyDown}
            rows={1}
            maxLength={2000}
            placeholder={tx(locale, "Tulis pertanyaan...", "Write a question...")}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line/12 bg-raised px-3.5 py-2.5 text-sm text-strong placeholder:text-faint focus-visible:border-accent focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={pending || !draft.trim() || !sessionQuery.isSuccess}
            aria-label={tx(locale, "Kirim pertanyaan", "Send question")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white disabled:opacity-40"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 text-[11px] text-faint">
          {tx(
            locale,
            "Jawaban AI bersifat panduan umum, bukan nasihat hukum atau keuangan resmi.",
            "AI responses are general guidance, not formal legal or financial advice.",
          )}
        </p>
      </form>
    </section>
  );
}
