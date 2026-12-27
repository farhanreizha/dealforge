"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Calendar, Save, Send, X } from "lucide-react";
import { CampaignStatusBadge } from "@/components/status-badge";
import { formatCompactNumber, formatIDR } from "@/lib/format";
import {
  computeDefaultPitchAmount,
  formatRateCardLabel,
  formatShortDate,
} from "@/modules/creator/workspace";
import type { CampaignStatus } from "@/server/db/schema";

export interface ExploreCampaignItem {
  id: string;
  brandName: string;
  title: string;
  category: string;
  brief: string;
  totalBudget: number;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
}

interface MediaKitPreview {
  youtubeHandle: string | null;
  subscriberCount: number;
  avgViews: number;
  engagementRate: number;
}

interface Props {
  campaigns: ExploreCampaignItem[];
  mediaKit: MediaKitPreview | null;
  rateCard: Record<string, number>;
}

const PITCH_MIN_CHARS = 20;

export function CreatorExploreCampaigns({
  campaigns,
  mediaKit,
  rateCard,
}: Props) {
  const router = useRouter();
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedCampaign, setSelectedCampaign] =
    useState<ExploreCampaignItem | null>(null);
  const [title, setTitle] = useState("");
  const [pitchSummary, setPitchSummary] = useState("");
  const [agreedAmount, setAgreedAmount] = useState("15000000");
  const [submitting, setSubmitting] = useState<"draft" | "submitted" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const rateCardEntries = useMemo(
    () => Object.entries(rateCard).filter(([, amount]) => amount > 0),
    [rateCard]
  );

  const openCount = useMemo(
    () => campaigns.filter((c) => c.status === "open").length,
    [campaigns]
  );

  const visibleCampaigns = useMemo(
    () => (openOnly ? campaigns.filter((c) => c.status === "open") : campaigns),
    [campaigns, openOnly]
  );

  const isDirty = pitchSummary.trim().length > 0;

  const closeImmediately = useCallback(() => {
    setSelectedCampaign(null);
    setConfirmDiscard(false);
    setError(null);
    setFieldErrors({});
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  const requestClose = useCallback(() => {
    if (submitting !== null) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    closeImmediately();
  }, [submitting, isDirty, confirmDiscard, closeImmediately]);

  function openPitchModal(
    cmp: ExploreCampaignItem,
    trigger: HTMLButtonElement | null
  ) {
    triggerRef.current = trigger;
    const defaultAmount = computeDefaultPitchAmount(rateCard, cmp.totalBudget);
    setSelectedCampaign(cmp);
    setTitle(`${cmp.brandName} — Sponsored Video Integration`);
    setPitchSummary("");
    setAgreedAmount(String(defaultAmount));
    setError(null);
    setFieldErrors({});
    setConfirmDiscard(false);
  }

  // Focus management, Escape dismiss, body scroll lock, and Tab focus trap
  useEffect(() => {
    if (!selectedCampaign) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    titleInputRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        requestClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCampaign, requestClose]);

  async function handleSubmit(mode: "draft" | "submitted") {
    if (!selectedCampaign) return;
    setSubmitting(mode);
    setError(null);
    setFieldErrors({});
    setConfirmDiscard(false);

    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          campaignId: selectedCampaign.id,
          title,
          pitchSummary,
          agreedAmount: Number(agreedAmount) || 0,
        }),
      });

      const data = (await res.json()) as {
        deal?: { id: string };
        error?: string;
        details?: Record<string, string[]>;
      };

      if (!res.ok) {
        if (data.details) {
          const nextFieldErrors: Record<string, string> = {};
          for (const [field, messages] of Object.entries(data.details)) {
            if (messages && messages.length > 0) {
              nextFieldErrors[field] = messages[0];
            }
          }
          setFieldErrors(nextFieldErrors);
          const firstDetail = Object.values(nextFieldErrors)[0];
          setError(firstDetail ?? data.error ?? "Failed to submit pitch.");
        } else {
          setError(data.error ?? "Failed to submit pitch.");
        }
        return;
      }

      setSelectedCampaign(null);
      if (data.deal?.id) {
        router.push(`/deals/${data.deal.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error while submitting pitch.");
    } finally {
      setSubmitting(null);
    }
  }

  const summaryCharCount = pitchSummary.trim().length;
  const numericAmount = Number(agreedAmount) || 0;

  return (
    <section
      id="explore-campaigns"
      aria-labelledby="explore-campaigns-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="explore-campaigns-heading"
            className="font-display text-lg font-bold tracking-tight text-ink"
          >
            Explore Brand Campaigns{" "}
            <span className="font-mono text-sm font-medium tabular-nums text-ink-muted">
              ({visibleCampaigns.length})
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Pitch open sponsorship briefs with an immutable snapshot of your Media Kit.
          </p>
        </div>

        {campaigns.length > 0 && (
          <button
            type="button"
            aria-pressed={openOnly}
            onClick={() => setOpenOnly((prev) => !prev)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition sm:min-h-9 ${
              openOnly
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border bg-surface-elevated text-ink-secondary hover:border-border-strong hover:text-ink"
            }`}
          >
            Open only
            <span
              className={`font-mono text-xs tabular-nums ${
                openOnly ? "text-accent-foreground/85" : "text-ink-muted"
              }`}
            >
              {openCount}
            </span>
          </button>
        )}
      </div>

      {visibleCampaigns.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface-elevated p-6 text-center sm:p-8">
          <h3 className="font-display text-base font-bold text-ink">
            {campaigns.length === 0
              ? "No brand campaigns available yet"
              : "No open brand campaigns right now"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">
            {campaigns.length === 0
              ? "When brands publish sponsorship briefs, they will appear here ready for your pitch."
              : "All current campaigns are closed for new pitches. Toggle off the Open only filter to view past campaigns."}
          </p>
          {openOnly && campaigns.length > 0 && (
            <button
              type="button"
              onClick={() => setOpenOnly(false)}
              className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink-secondary transition hover:border-border-strong hover:text-ink sm:min-h-9"
            >
              Show all campaigns
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleCampaigns.map((cmp) => {
            const isOpen = cmp.status === "open";
            return (
              <div
                key={cmp.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-accent">
                      {cmp.brandName} · {cmp.category}
                    </span>
                    <CampaignStatusBadge status={cmp.status} />
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-balance text-ink">
                    {cmp.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-pretty text-ink-secondary">
                    {cmp.brief}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                  <div className="space-y-0.5 text-xs text-ink-muted">
                    <p className="inline-flex items-center gap-1">
                      <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>
                        {formatShortDate(cmp.startDate)} –{" "}
                        {formatShortDate(cmp.endDate)}
                      </span>
                    </p>
                    <p>
                      Budget:{" "}
                      <span className="font-mono font-semibold tabular-nums text-ink">
                        {formatIDR(cmp.totalBudget)}
                      </span>
                    </p>
                  </div>

                  {isOpen ? (
                    <button
                      type="button"
                      onClick={(e) => openPitchModal(cmp, e.currentTarget)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition hover:bg-accent-hover sm:min-h-10"
                    >
                      <Send aria-hidden="true" className="h-3.5 w-3.5" />
                      Submit Pitch
                    </button>
                  ) : (
                    <span className="inline-flex min-h-10 items-center rounded-xl border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-muted">
                      Campaign Closed
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedCampaign && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-band-ink/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              requestClose();
            }
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pitch-modal-title"
            aria-describedby="pitch-modal-brief"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface-elevated p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                  {selectedCampaign.brandName} · {selectedCampaign.category}
                </p>
                <h3
                  id="pitch-modal-title"
                  className="mt-0.5 font-display text-lg font-bold text-ink"
                >
                  Pitch for: {selectedCampaign.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close pitch dialog"
                onClick={requestClose}
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {/* Campaign Brief Reference (eliminates Memory Bridge) */}
            <div
              id="pitch-modal-brief"
              className="mt-3 rounded-xl border border-border bg-surface p-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-ink">
                <span>
                  Period: {formatShortDate(selectedCampaign.startDate)} –{" "}
                  {formatShortDate(selectedCampaign.endDate)}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  Campaign Budget: {formatIDR(selectedCampaign.totalBudget)}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-ink-secondary">
                {selectedCampaign.brief}
              </p>
            </div>

            {mediaKit ? (
              <div className="mt-3 rounded-xl border border-accent/25 bg-accent-soft p-3 text-xs text-ink">
                <p className="font-semibold text-accent">
                  Immutable Media Kit Snapshot (frozen on Submit):
                </p>
                <p className="mt-1 font-mono tabular-nums text-ink-secondary">
                  {mediaKit.youtubeHandle ?? "@creator"} ·{" "}
                  {formatCompactNumber(mediaKit.subscriberCount)} subs ·{" "}
                  {formatCompactNumber(mediaKit.avgViews)} avg views ·{" "}
                  {mediaKit.engagementRate}% ER
                </p>
              </div>
            ) : (
              <div
                role="status"
                className="mt-3 flex items-start gap-2 rounded-xl border border-warning-border bg-warning-soft p-3 text-xs text-warning"
              >
                <AlertTriangle
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <p>
                  Your Media Kit is empty. Save this pitch as a private draft and complete or sync your Media Kit before submitting so brands see verified audience metrics.
                </p>
              </div>
            )}

            {confirmDiscard && (
              <div
                role="alert"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning-border bg-warning-soft px-3.5 py-2.5 text-xs text-warning"
              >
                <span className="font-medium">
                  You have unsaved pitch notes. Save as draft or discard?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting !== null}
                    onClick={() => void handleSubmit("draft")}
                    className="min-h-9 rounded-lg border border-warning-border bg-surface-elevated px-3 py-1 text-xs font-semibold text-ink hover:bg-surface disabled:opacity-50"
                  >
                    {submitting === "draft" ? "Saving..." : "Save Draft"}
                  </button>
                  <button
                    type="button"
                    onClick={closeImmediately}
                    className="min-h-9 rounded-lg bg-danger px-3 py-1 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Discard
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
              >
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSubmit("submitted");
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  if (submitting === null) {
                    void handleSubmit("submitted");
                  }
                }
              }}
              noValidate
              className="mt-4 space-y-4"
            >
              <div>
                <label
                  htmlFor="pitch-title"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Pitch Title
                </label>
                <input
                  ref={titleInputRef}
                  id="pitch-title"
                  required
                  minLength={3}
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.title)}
                  aria-describedby={
                    fieldErrors.title ? "pitch-title-error" : undefined
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-accent sm:min-h-10"
                />
                {fieldErrors.title && (
                  <p id="pitch-title-error" className="mt-1 text-xs text-danger">
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="pitch-summary"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Content Concept &amp; Pitch Summary
                  </label>
                  <span
                    id="pitch-summary-count"
                    className={`font-mono text-xs tabular-nums ${
                      summaryCharCount >= PITCH_MIN_CHARS
                        ? "text-verified"
                        : "text-ink-muted"
                    }`}
                  >
                    {summaryCharCount} / {PITCH_MIN_CHARS} min chars to submit
                  </span>
                </div>
                <textarea
                  id="pitch-summary"
                  rows={4}
                  maxLength={3000}
                  placeholder="Outline your video angle, integration placement, expected deliverables, and timeline..."
                  value={pitchSummary}
                  onChange={(e) => setPitchSummary(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.pitchSummary)}
                  aria-describedby={
                    fieldErrors.pitchSummary
                      ? "pitch-summary-count pitch-summary-error"
                      : "pitch-summary-count"
                  }
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-ink focus:border-accent"
                />
                {fieldErrors.pitchSummary && (
                  <p
                    id="pitch-summary-error"
                    className="mt-1 text-xs text-danger"
                  >
                    {fieldErrors.pitchSummary}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="pitch-amount"
                    className="block text-xs font-medium text-ink-secondary"
                  >
                    Proposed Deal Value (IDR)
                  </label>
                  <span
                    id="pitch-amount-preview"
                    className="font-mono text-xs font-semibold tabular-nums text-ink"
                  >
                    {formatIDR(numericAmount)}
                  </span>
                </div>
                <input
                  id="pitch-amount"
                  type="number"
                  min={0}
                  step={500000}
                  value={agreedAmount}
                  onChange={(e) => setAgreedAmount(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.agreedAmount)}
                  aria-describedby={
                    fieldErrors.agreedAmount
                      ? "pitch-amount-preview pitch-amount-error"
                      : "pitch-amount-preview"
                  }
                  className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 font-mono text-sm tabular-nums text-ink focus:border-accent sm:min-h-10"
                />
                {numericAmount < 100_000 && (
                  <p className="mt-1 text-xs text-ink-muted">
                    Minimum Rp100.000 required to submit (Rp0 allowed for private drafts).
                  </p>
                )}
                {fieldErrors.agreedAmount && (
                  <p
                    id="pitch-amount-error"
                    className="mt-1 text-xs text-danger"
                  >
                    {fieldErrors.agreedAmount}
                  </p>
                )}

                {rateCardEntries.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-ink-muted">
                      Your rate card:
                    </span>
                    {rateCardEntries.map(([key, amount]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAgreedAmount(String(amount))}
                        className="min-h-9 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary transition hover:border-accent hover:text-accent"
                      >
                        {formatRateCardLabel(key)}:{" "}
                        <span className="font-mono tabular-nums">
                          {formatIDR(amount)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={submitting !== null}
                    onClick={() => void handleSubmit("draft")}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-4 py-2 text-xs font-semibold text-ink-secondary transition hover:border-border-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10"
                  >
                    <Save aria-hidden="true" className="h-3.5 w-3.5" />
                    {submitting === "draft" ? "Saving..." : "Save as Draft"}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting !== null}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10"
                  >
                    <Send aria-hidden="true" className="h-3.5 w-3.5" />
                    {submitting === "submitted"
                      ? "Submitting..."
                      : "Submit Pitch"}
                  </button>
                </div>
                <p className="text-right text-xs text-ink-muted">
                  Drafts stay private and editable. Submitting shares your pitch with the brand and freezes your Media Kit snapshot.
                </p>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
