"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  GitCompare,
  Loader2,
  Pencil,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  duplicateOnlinePlan,
  duplicateReport,
  patchOnlinePlan,
  patchReport,
} from "@/lib/client/api";
import { cn, formatDateId } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { planHref, usePlanOptions, type PlanOption } from "@/lib/client/planHistory";

type FilterTab = "all" | "favorites" | "offline" | "online" | "archived";

export function PlanManagerDrawer({
  open,
  onClose,
  activePlanKey,
  onRequestDelete,
  onOpenCompare,
  isAuthenticated,
}: {
  open: boolean;
  onClose: () => void;
  activePlanKey?: string;
  onRequestDelete: (plan: PlanOption) => void;
  onOpenCompare: (reportIds: string[]) => void;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { locale } = useLocale();
  const { plans, isLoading } = usePlanOptions({ includeArchived: true });

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (editingKey) {
        setEditingKey(null);
      } else {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingKey, onClose, open]);

  const filteredPlans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plans.filter((plan) => {
      if (filter === "archived" && !plan.isArchived) return false;
      if (filter !== "archived" && plan.isArchived) return false;
      if (filter === "favorites" && !plan.isFavorite) return false;
      if (filter === "offline" && plan.model !== "offline") return false;
      if (filter === "online" && plan.model !== "online") return false;
      if (!q) return true;
      return (
        plan.title.toLowerCase().includes(q) ||
        plan.subtitle.toLowerCase().includes(q) ||
        plan.id.toLowerCase().includes(q) ||
        plan.model.includes(q)
      );
    });
  }, [filter, plans, query]);

  if (!open) return null;

  async function invalidatePlans() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["reports", "history"] }),
      queryClient.invalidateQueries({ queryKey: ["online-plans", "history"] }),
    ]);
  }

  async function handleToggleFavorite(plan: PlanOption) {
    if (!isAuthenticated) return;
    setActionError(null);
    setBusyKey(plan.key);
    try {
      const next = !plan.isFavorite;
      if (plan.model === "offline") {
        await patchReport(plan.id, { isFavorite: next });
      } else {
        await patchOnlinePlan(plan.id, { isFavorite: next });
      }
      await invalidatePlans();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : tx(locale, "Gagal memperbarui favorit.", "Failed to update favorite."));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveRename(plan: PlanOption) {
    if (!isAuthenticated) return;
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      setEditingKey(null);
      return;
    }
    setActionError(null);
    setBusyKey(plan.key);
    try {
      if (plan.model === "offline") {
        await patchReport(plan.id, { title: trimmed });
      } else {
        await patchOnlinePlan(plan.id, { title: trimmed });
      }
      await invalidatePlans();
      setEditingKey(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : tx(locale, "Gagal mengubah nama rencana.", "Failed to rename plan."));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDuplicate(plan: PlanOption) {
    if (!isAuthenticated) return;
    setActionError(null);
    setBusyKey(plan.key);
    try {
      if (plan.model === "offline") {
        const { report } = await duplicateReport(plan.id);
        await invalidatePlans();
        onClose();
        router.push(planHref({ model: "offline", id: report.id }));
      } else {
        const cloned = await duplicateOnlinePlan(plan.id);
        await invalidatePlans();
        onClose();
        router.push(planHref({ model: "online", id: cloned.id }));
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : tx(locale, "Gagal menduplikasi rencana.", "Failed to duplicate plan."));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleArchive(plan: PlanOption) {
    if (!isAuthenticated) return;
    setActionError(null);
    setBusyKey(plan.key);
    try {
      const next = !plan.isArchived;
      if (plan.model === "offline") {
        await patchReport(plan.id, { isArchived: next });
      } else {
        await patchOnlinePlan(plan.id, { isArchived: next });
      }
      await invalidatePlans();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : tx(locale, "Gagal mengubah status arsip.", "Failed to update archive status."));
    } finally {
      setBusyKey(null);
    }
  }

  function toggleCompareId(reportId: string) {
    setCompareIds((prev) => {
      if (prev.includes(reportId)) return prev.filter((id) => id !== reportId);
      if (prev.length >= 3) return prev;
      return [...prev, reportId];
    });
  }

  const tabs: Array<{ id: FilterTab; label: string }> = [
    { id: "all", label: tx(locale, "Semua", "All") },
    { id: "favorites", label: tx(locale, "Favorit", "Favorites") },
    { id: "offline", label: "Offline" },
    { id: "online", label: "Online" },
    { id: "archived", label: tx(locale, "Arsip", "Archived") },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tx(locale, "Kelola Rencana Bisnis", "Manage Business Plans")}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-[780px] flex-col overflow-hidden rounded-3xl border border-line/15 bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-medium text-strong">
              {tx(locale, "Kelola & Bandingkan Rencana", "Manage & Compare Plans")}
            </h2>
            <p className="text-xs text-muted">
              {tx(
                locale,
                "Cari, ubah nama, favoritkan, duplikasi, arsipkan, atau pilih hingga 3 lokasi offline untuk dibandingkan.",
                "Search, rename, favorite, duplicate, archive, or select up to 3 offline locations to compare.",
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tx(locale, "Tutup pengelola rencana", "Close plan manager")}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-line/10 hover:text-strong"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 border-b border-line/10 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tx(locale, "Cari judul, alamat, niche, atau ID...", "Search title, address, niche, or ID...")}
                className="h-9 w-full rounded-xl border border-line/15 bg-raised pl-9 pr-3 text-sm text-strong placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>

            {compareIds.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCompare(compareIds);
                }}
                className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium"
              >
                <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {tx(locale, `Bandingkan (${compareIds.length})`, `Compare (${compareIds.length})`)}
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    filter === tab.id
                      ? "bg-accent text-white"
                      : "border border-line/12 bg-raised text-muted hover:text-strong",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-muted">
              {tx(
                locale,
                `Dipilih untuk banding: ${compareIds.length}/3 lokasi offline`,
                `Selected to compare: ${compareIds.length}/3 offline locations`,
              )}
            </span>
          </div>
        </div>

        {actionError && (
          <div className="mx-5 mt-3 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
            {actionError}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{tx(locale, "Memuat daftar rencana...", "Loading plans...")}</span>
            </div>
          ) : filteredPlans.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              {tx(locale, "Tidak ada rencana pada filter ini.", "No plans match this filter.")}
            </p>
          ) : (
            <ul className="space-y-2.5">
              {filteredPlans.map((plan) => {
                const isBusy = busyKey === plan.key;
                const isEditing = editingKey === plan.key;
                const isActive = plan.key === activePlanKey;
                const isCompared = plan.model === "offline" && compareIds.includes(plan.id);

                return (
                  <li
                    key={plan.key}
                    className={cn(
                      "rounded-2xl border p-3.5 transition-colors",
                      isActive ? "border-accent/40 bg-accent/8" : "border-line/10 bg-raised/70",
                    )}
                  >
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {plan.model === "offline" && (
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-muted">
                              <input
                                type="checkbox"
                                checked={isCompared}
                                disabled={!isCompared && compareIds.length >= 3}
                                onChange={() => toggleCompareId(plan.id)}
                                className="h-3.5 w-3.5 rounded accent-accent"
                              />
                              <span>{tx(locale, "Bandingkan", "Compare")}</span>
                            </label>
                          )}
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                              plan.model === "offline"
                                ? "bg-accent/20 text-accent-soft"
                                : "bg-info/20 text-info",
                            )}
                          >
                            {plan.model}
                          </span>
                          {plan.isFavorite && (
                            <Star className="h-3.5 w-3.5 fill-warning text-warning" aria-hidden="true" />
                          )}
                          {plan.score !== null && (
                            <span className="rounded-full border border-line/10 px-2 py-0.5 font-mono text-[10px] text-body">
                              {tx(locale, "Skor", "Score")} {plan.score}
                            </span>
                          )}
                        </div>

                        {isEditing ? (
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") void handleSaveRename(plan);
                                if (e.key === "Escape") setEditingKey(null);
                              }}
                              className="h-8 flex-1 rounded-lg border border-accent/50 bg-surface px-2.5 text-sm text-strong focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => void handleSaveRename(plan)}
                              disabled={isBusy}
                              aria-label={tx(locale, "Simpan nama", "Save name")}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              router.push(planHref(plan));
                            }}
                            className="mt-1.5 block max-w-full text-left"
                          >
                            <p className="truncate text-sm font-medium text-strong hover:text-accent-soft">
                              {plan.title}
                            </p>
                            <p className="truncate text-xs text-muted">{plan.subtitle}</p>
                          </button>
                        )}

                        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted">
                          <span>
                            {tx(locale, "Dibuat:", "Created:")} {formatDateId(plan.createdAt, locale)}
                          </span>
                          {plan.updatedAt && plan.updatedAt !== plan.createdAt && (
                            <span>
                              {tx(locale, "Diperbarui:", "Updated:")}{" "}
                              {formatDateId(plan.updatedAt, locale)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {isAuthenticated && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleToggleFavorite(plan)}
                              disabled={isBusy}
                              title={
                                plan.isFavorite
                                  ? tx(locale, "Hapus dari favorit", "Remove from favorites")
                                  : tx(locale, "Tandai favorit", "Mark as favorite")
                              }
                              aria-label={
                                plan.isFavorite
                                  ? tx(locale, "Hapus dari favorit", "Remove from favorites")
                                  : tx(locale, "Tandai favorit", "Mark as favorite")
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-line/10 hover:text-warning disabled:opacity-50"
                            >
                              <Star
                                className={cn("h-4 w-4", plan.isFavorite && "fill-warning text-warning")}
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingKey(plan.key);
                                setEditingTitle(plan.title);
                              }}
                              disabled={isBusy}
                              title={tx(locale, "Ubah nama", "Rename")}
                              aria-label={tx(locale, "Ubah nama", "Rename")}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-line/10 hover:text-strong disabled:opacity-50"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDuplicate(plan)}
                              disabled={isBusy}
                              title={tx(locale, "Duplikasi", "Duplicate")}
                              aria-label={tx(locale, "Duplikasi", "Duplicate")}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-line/10 hover:text-strong disabled:opacity-50"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleArchive(plan)}
                              disabled={isBusy}
                              title={
                                plan.isArchived
                                  ? tx(locale, "Pulihkan dari arsip", "Restore from archive")
                                  : tx(locale, "Arsipkan", "Archive")
                              }
                              aria-label={
                                plan.isArchived
                                  ? tx(locale, "Pulihkan dari arsip", "Restore from archive")
                                  : tx(locale, "Arsipkan", "Archive")
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-line/10 hover:text-strong disabled:opacity-50"
                            >
                              {plan.isArchived ? (
                                <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onRequestDelete(plan);
                          }}
                          disabled={isBusy}
                          title={tx(locale, "Hapus rencana", "Delete plan")}
                          aria-label={tx(locale, "Hapus rencana", "Delete plan")}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger/15 hover:text-danger disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
