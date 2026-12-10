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
  "/planning": "Pilihan mode perencanaan usaha",
  "/planning/offline": "Perencanaan usaha offline berbasis peta",
  "/planning/online": "Perencanaan usaha online berbasis marketplace",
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

type AssistantWidgetProps = {
  reportId?: string;
};

export function AssistantWidget({ reportId: activeReportId }: AssistantWidgetProps = {}) {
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

  const isOnlineReport = pathname.startsWith("/laporan/online/");
  const reportId =
    activeReportId ?? (isOnlineReport ? undefined : pathname.match(/^\/laporan\/([^/]+)/)?.[1]);
  const page = isOnlineReport
    ? "Laporan analisis usaha online"
    : reportId && pathname.startsWith("/laporan/")
      ? "Laporan analisis lokasi"
      : (PAGE_LABELS[pathname] ?? pathname);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Ignore storage quota or private-mode errors
    }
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
        className="no-print fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-accent pl-4 pr-5 text-sm font-medium text-white shadow-[0_12px_32px_rgba(82,102,235,0.45)] transition-transform [view-transition-name:assistant-widget] motion-safe:hover:scale-[1.03] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
      className="animate-pop-in no-print fixed inset-0 z-50 flex origin-bottom-right flex-col bg-surface [view-transition-name:assistant-widget] sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(620px,calc(100vh-40px))] sm:w-[400px] sm:rounded-3xl sm:border sm:border-line/12 sm:shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
    >
      <header className="flex items-center gap-3 border-b border-line/10 px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/20 text-accent-soft">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium text-strong">Asisten AI Ngebisnisyuk</h2>
          <p className="truncate text-xs text-muted">
            Tanya soal ide usaha, lokasi, modal, atau izin
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={resetChat}
            aria-label="Mulai percakapan baru"
            title="Mulai percakapan baru"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-line/10 hover:text-strong"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={close}
          aria-label="Tutup asisten"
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
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              Halo! Saya bisa bantu menjelaskan fitur Ngebisnisyuk!, menimbang ide usaha, dan
              menyiapkan rencana. Coba salah satu pertanyaan ini:
            </p>
            <div className="flex flex-col gap-2">
              {STARTER_QUESTIONS.map((question) => (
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
            Asisten sedang mengetik...
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-line/10 p-3">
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
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line/12 bg-raised px-3.5 py-2.5 text-sm text-strong placeholder:text-faint focus-visible:border-accent focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={pending || !draft.trim()}
            aria-label="Kirim pertanyaan"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white disabled:opacity-40"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 text-[11px] text-faint">
          Jawaban AI bersifat panduan umum, bukan nasihat hukum atau keuangan resmi.
        </p>
      </form>
    </section>
  );
}
