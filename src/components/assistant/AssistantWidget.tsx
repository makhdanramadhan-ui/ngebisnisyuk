"use client";

import { Bot, Loader2, MessageCircle, RotateCcw, Send, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ApiClientError, askAssistant, type AssistantChatMessage } from "@/lib/client/api";
import { cn } from "@/lib/client/format";
import { AssistantMessageText } from "./AssistantMessageText";

const STORAGE_KEY = "ngebisnisyuk:assistant";
const MAX_HISTORY = 12;
const STARTER_QUESTIONS = [
  "Usaha apa yang cocok dengan modal 10 juta?",
  "Bagaimana skor peluang lokasi dihitung?",
  "Izin apa saja yang perlu disiapkan untuk usaha kuliner?",
  "Apa bedanya mode usaha offline dan online?",
];

const PAGE_LABELS: Record<string, string> = {
  "/": "Beranda",
  "/dashboard": "Dashboard perencanaan usaha",
  "/masuk": "Halaman masuk",
  "/daftar": "Halaman daftar",
  "/privasi": "Kebijakan privasi",
  "/ketentuan": "Syarat dan ketentuan",
};

function readStoredMessages(): AssistantChatMessage[] {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as AssistantChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function AssistantWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantChatMessage[]>(() =>
    typeof window === "undefined" ? [] : readStoredMessages(),
  );
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  const reportId = pathname.match(/^\/laporan\/([^/]+)/)?.[1];
  const page = reportId ? "Laporan analisis lokasi" : (PAGE_LABELS[pathname] ?? pathname);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;

    const nextMessages = [...messages, { role: "user" as const, content }];
    setMessages(nextMessages);
    setDraft("");
    setError(null);
    setPending(true);

    try {
      const { reply } = await askAssistant(nextMessages.slice(-MAX_HISTORY), { page, reportId });
      setMessages((current) => [...current, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal menghubungi asisten. Periksa koneksi Anda.",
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

  function resetChat() {
    setMessages([]);
    setError(null);
    inputRef.current?.focus();
  }

  if (!open) {
    return (
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buka Asisten AI Ngebisnisyuk"
        className="no-print fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-[#5266EB] pl-4 pr-5 text-sm font-medium text-white shadow-[0_12px_32px_rgba(82,102,235,0.45)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">Tanya Asisten AI</span>
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label="Asisten AI Ngebisnisyuk"
      onKeyDown={(event) => event.key === "Escape" && close()}
      className="no-print fixed inset-0 z-50 flex flex-col bg-[#1E1E2A] sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(620px,calc(100vh-40px))] sm:w-[400px] sm:rounded-3xl sm:border sm:border-white/12 sm:shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
    >
      <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5266EB]/20 text-[#9CB4E8]">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium text-[#F4F5F9]">Asisten AI Ngebisnisyuk</h2>
          <p className="truncate text-xs text-[#C3C3CC]">
            Tanya soal ide usaha, lokasi, modal, atau izin
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={resetChat}
            aria-label="Mulai percakapan baru"
            title="Mulai percakapan baru"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#C3C3CC] hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={close}
          aria-label="Tutup asisten"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#C3C3CC] hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-[#C3C3CC]">
              Halo! Saya bisa bantu menjelaskan fitur Ngebisnisyuk!, menimbang ide usaha, dan
              menyiapkan rencana. Coba salah satu pertanyaan ini:
            </p>
            <div className="flex flex-col gap-2">
              {STARTER_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => void send(question)}
                  className="rounded-2xl border border-white/12 bg-[#272735] px-3.5 py-2.5 text-left text-sm text-[#EDEDF3] hover:border-[#5266EB]/60"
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
              "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
              message.role === "user"
                ? "ml-auto whitespace-pre-wrap bg-[#5266EB] text-white"
                : "bg-[#272735] text-[#EDEDF3]",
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
          <div className="inline-flex items-center gap-2 rounded-2xl bg-[#272735] px-3.5 py-2.5 text-sm text-[#C3C3CC]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Asisten sedang mengetik...
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-[#FC92B4]/30 bg-[#FC92B4]/10 px-3.5 py-2.5 text-sm text-[#FC92B4]"
          >
            {error}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-white/10 p-3">
        <div className="flex items-end gap-2">
          <label htmlFor="assistant-input" className="sr-only">
            Tulis pertanyaan
          </label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleInputKeyDown}
            rows={1}
            maxLength={2000}
            placeholder="Tulis pertanyaan..."
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-white/12 bg-[#272735] px-3.5 py-2.5 text-sm text-[#F4F5F9] placeholder:text-[#9898A6] focus-visible:border-[#5266EB] focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={pending || !draft.trim()}
            aria-label="Kirim pertanyaan"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5266EB] text-white disabled:opacity-40"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 text-[11px] text-[#9898A6]">
          Jawaban AI bersifat panduan umum, bukan nasihat hukum atau keuangan resmi.
        </p>
      </form>
    </section>
  );
}
