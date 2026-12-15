"use client";

import { Check, Copy, Link2, Loader2, Share2, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createReportShare,
  listReportShares,
  revokeReportShare,
  type ShareLinkItem,
} from "@/lib/auth/client";
import { tx, useLocale } from "@/lib/client/locale";
import type { SharePlanType } from "@/lib/supabase/shares";

type SharePlanControlProps = {
  planType: SharePlanType;
  sourceId: string;
};

export function SharePlanControl({ planType, sourceId }: SharePlanControlProps) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [shares, setShares] = useState<ShareLinkItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [revokingToken, setRevokingToken] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const loadShares = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listReportShares(planType, sourceId);
      setShares(items.filter((item) => !item.revokedAt));
    } catch {
      setError(tx(locale, "Gagal memuat daftar tautan berbagi.", "Failed to load share links."));
    } finally {
      setLoading(false);
    }
  }, [locale, planType, sourceId]);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      void loadShares();
    }
  }

  async function copyShareUrl(token: string, relativeUrl: string) {
    const fullUrl = `${window.location.origin}${relativeUrl}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken((prev) => (prev === token ? null : prev)), 2000);
    } catch {
      window.prompt(tx(locale, "Salin tautan berbagi:", "Copy share link:"), fullUrl);
    }
  }

  async function handleCreate() {
    setCreating(true);
    setError(null);
    try {
      const share = await createReportShare(planType, sourceId);
      setShares((prev) => [share, ...prev]);
      await copyShareUrl(share.token, share.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tx(locale, "Gagal membuat tautan berbagi.", "Failed to create share link."),
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(token: string) {
    setRevokingToken(token);
    setError(null);
    try {
      const ok = await revokeReportShare(token);
      if (!ok) {
        throw new Error(tx(locale, "Gagal mencabut tautan.", "Failed to revoke link."));
      }
      setShares((prev) => prev.filter((item) => item.token !== token));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tx(locale, "Gagal mencabut tautan berbagi.", "Failed to revoke share link."),
      );
    } finally {
      setRevokingToken(null);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
      >
        <Share2 className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
        <span>{tx(locale, "Bagikan Link", "Share Link")}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={tx(locale, "Kelola tautan berbagi", "Manage share links")}
          className="mercury-card absolute left-0 top-11 z-40 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line/14 bg-surface p-4 shadow-xl sm:left-auto sm:right-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-strong">
                {tx(locale, "Tautan Berbagi Publik", "Public Share Links")}
              </p>
              <p className="text-[11px] text-muted">
                {tx(
                  locale,
                  "Snapshot baca-saja, dapat dicabut kapan saja.",
                  "Read-only snapshot, revocable anytime.",
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-muted hover:text-strong"
              aria-label={tx(locale, "Tutup panel bagikan", "Close share panel")}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleCreate()}
            disabled={creating}
            className="mercury-btn-primary mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium disabled:opacity-60"
          >
            {creating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {creating
                ? tx(locale, "Membuat snapshot...", "Creating snapshot...")
                : tx(locale, "Buat Tautan Snapshot Baru", "Create Snapshot Link")}
            </span>
          </button>

          {error && <p className="mt-2 text-xs text-danger">{error}</p>}

          <div className="mt-3 space-y-2">
            {loading ? (
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>{tx(locale, "Memuat tautan aktif...", "Loading active links...")}</span>
              </p>
            ) : shares.length === 0 ? (
              <p className="text-xs text-muted">
                {tx(
                  locale,
                  "Belum ada tautan publik aktif (laporan privat).",
                  "No active public links yet (report is private).",
                )}
              </p>
            ) : (
              shares.map((share) => (
                <div
                  key={share.token}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line/70 px-2.5 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[11px] text-strong">{share.url}</p>
                    <p className="text-[10px] text-muted">
                      {new Date(share.createdAt).toLocaleDateString(
                        locale === "en" ? "en-US" : "id-ID",
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyShareUrl(share.token, share.url)}
                    className="rounded-lg p-1.5 text-muted hover:text-strong"
                    title={tx(locale, "Salin tautan", "Copy link")}
                    aria-label={tx(locale, "Salin tautan", "Copy link")}
                  >
                    {copiedToken === share.token ? (
                      <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRevoke(share.token)}
                    disabled={revokingToken === share.token}
                    className="rounded-lg p-1.5 text-muted hover:text-danger disabled:opacity-50"
                    title={tx(locale, "Cabut tautan", "Revoke link")}
                    aria-label={tx(locale, "Cabut tautan", "Revoke link")}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
