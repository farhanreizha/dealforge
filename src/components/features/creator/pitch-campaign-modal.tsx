"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Calendar, Save, Send } from "lucide-react";
import {
  AlertBanner,
  Button,
  Input,
  ModalDialog,
  Textarea,
} from "@/components/ui";
import { useCreatePitchMutation } from "@/hooks/use-deal-mutations";
import { extractErrorMessage, extractFieldErrors } from "@/lib/client-api";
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

export interface MediaKitPreview {
  youtubeHandle: string | null;
  subscriberCount: number;
  avgViews: number;
  engagementRate: number;
}

interface PitchCampaignModalProps {
  campaign: ExploreCampaignItem | null;
  mediaKit: MediaKitPreview | null;
  rateCard: Record<string, number>;
  onClose: () => void;
}

const PITCH_MIN_CHARS = 20;

export function PitchCampaignModal({
  campaign,
  mediaKit,
  rateCard,
  onClose,
}: PitchCampaignModalProps) {
  const router = useRouter();
  const createPitchMutation = useCreatePitchMutation();
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState("");
  const [pitchSummary, setPitchSummary] = useState("");
  const [agreedAmount, setAgreedAmount] = useState("15000000");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const rateCardEntries = useMemo(
    () => Object.entries(rateCard).filter(([, amount]) => amount > 0),
    [rateCard]
  );

  useEffect(() => {
    if (!campaign) return;
    const defaultAmount = computeDefaultPitchAmount(
      rateCard,
      campaign.totalBudget
    );
    setTitle(`${campaign.brandName} — Sponsored Video Integration`);
    setPitchSummary("");
    setAgreedAmount(String(defaultAmount));
    setError(null);
    setFieldErrors({});
    setConfirmDiscard(false);
  }, [campaign, rateCard]);

  const isDirty = pitchSummary.trim().length > 0;
  const submittingMode = createPitchMutation.isPending
    ? (createPitchMutation.variables?.mode ?? null)
    : null;

  function closeImmediately() {
    setConfirmDiscard(false);
    setError(null);
    setFieldErrors({});
    onClose();
  }

  function requestClose() {
    if (createPitchMutation.isPending) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    closeImmediately();
  }

  async function handleSubmit(mode: "draft" | "submitted") {
    if (!campaign) return;
    setError(null);
    setFieldErrors({});
    setConfirmDiscard(false);

    try {
      const data = await createPitchMutation.mutateAsync({
        mode,
        campaignId: campaign.id,
        title,
        pitchSummary,
        agreedAmount: Number(agreedAmount) || 0,
      });

      onClose();
      if (data.deal?.id) {
        router.push(`/deals/${data.deal.id}`);
      } else {
        router.refresh();
      }
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setError(extractErrorMessage(err, "Failed to submit pitch."));
    }
  }

  const summaryCharCount = pitchSummary.trim().length;
  const numericAmount = Number(agreedAmount) || 0;

  return (
    <ModalDialog
      open={Boolean(campaign)}
      onClose={requestClose}
      disableClose={createPitchMutation.isPending}
      title={campaign ? `Pitch for ${campaign.title}` : "Submit Pitch"}
      subtitle={
        campaign ? `${campaign.brandName} · ${campaign.category}` : undefined
      }
      closeLabel="Close pitch dialog"
      maxWidthClass="max-w-xl"
      describedById="pitch-modal-brief"
      initialFocusRef={titleInputRef}
      bodyClassName="p-0"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-pretty text-ink-muted">
            Drafts stay private. Submitting freezes your Media Kit snapshot.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              disabled={createPitchMutation.isPending}
              loading={submittingMode === "draft"}
              loadingText="Saving..."
              onClick={() => void handleSubmit("draft")}
              className="sm:min-h-10"
            >
              <Save aria-hidden="true" className="h-3.5 w-3.5" />
              Save as Draft
            </Button>
            <Button
              type="submit"
              form="pitch-form"
              variant="primary"
              size="md"
              disabled={createPitchMutation.isPending}
              loading={submittingMode === "submitted"}
              loadingText="Submitting..."
              className="sm:min-h-10"
            >
              <Send aria-hidden="true" className="h-3.5 w-3.5" />
              Submit Pitch
            </Button>
          </div>
        </div>
      }
    >
      {campaign && (
        <>
          <div
            id="pitch-modal-brief"
            className="border-b border-border bg-surface px-5 py-3.5 text-xs sm:px-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-ink">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <Calendar
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-ink-muted"
                />
                {formatShortDate(campaign.startDate)} –{" "}
                {formatShortDate(campaign.endDate)}
              </span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                Budget: {formatIDR(campaign.totalBudget)}
              </span>
            </div>
            <p className="mt-1.5 leading-relaxed text-pretty text-ink-secondary">
              {campaign.brief}
            </p>

            <div className="mt-3 border-t border-border pt-2.5">
              {mediaKit ? (
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="font-semibold text-accent">
                    Frozen Media Kit Snapshot
                  </span>
                  <span className="font-mono tabular-nums text-ink-secondary">
                    {mediaKit.youtubeHandle ?? "@creator"} ·{" "}
                    {formatCompactNumber(mediaKit.subscriberCount)} subs ·{" "}
                    {formatCompactNumber(mediaKit.avgViews)} avg views ·{" "}
                    {mediaKit.engagementRate}% ER
                  </span>
                </div>
              ) : (
                <div
                  role="status"
                  className="flex items-start gap-2 text-warning"
                >
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                  <p className="text-pretty">
                    Your Media Kit is empty. Save as a private draft and
                    complete or sync your Media Kit before submitting so brands
                    see verified metrics.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="px-5 py-5 sm:px-6">
            {confirmDiscard && (
              <AlertBanner
                tone="warning"
                className="mb-4 flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  You have unsaved pitch notes. Save as draft or discard?
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDiscard(false)}
                  >
                    Keep editing
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={createPitchMutation.isPending}
                    loading={submittingMode === "draft"}
                    loadingText="Saving..."
                    onClick={() => void handleSubmit("draft")}
                  >
                    Save Draft
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={closeImmediately}
                  >
                    Discard
                  </Button>
                </div>
              </AlertBanner>
            )}

            {error && (
              <AlertBanner tone="danger" className="mb-4">
                {error}
              </AlertBanner>
            )}

            <form
              id="pitch-form"
              onSubmit={(e) => {
                e.preventDefault();
                void handleSubmit("submitted");
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  if (!createPitchMutation.isPending) {
                    void handleSubmit("submitted");
                  }
                }
              }}
              noValidate
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="pitch-title"
                  className="block text-xs font-semibold text-ink-secondary"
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
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none sm:min-h-10"
                />
                {fieldErrors.title && (
                  <p
                    id="pitch-title-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-danger"
                  >
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="pitch-summary"
                    className="block text-xs font-semibold text-ink-secondary"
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
                    {summaryCharCount} / {PITCH_MIN_CHARS} min chars
                  </span>
                </div>
                <Textarea
                  id="pitch-summary"
                  rows={4}
                  maxLength={3000}
                  placeholder="Outline your video angle, integration placement, expected deliverables, and timeline..."
                  value={pitchSummary}
                  onChange={(e) => setPitchSummary(e.target.value)}
                  hasError={Boolean(fieldErrors.pitchSummary)}
                  aria-describedby={
                    fieldErrors.pitchSummary
                      ? "pitch-summary-count pitch-summary-error"
                      : "pitch-summary-count"
                  }
                  className="mt-1.5 leading-relaxed"
                />
                {fieldErrors.pitchSummary && (
                  <p
                    id="pitch-summary-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-danger"
                  >
                    {fieldErrors.pitchSummary}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="pitch-amount"
                    className="block text-xs font-semibold text-ink-secondary"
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
                <Input
                  id="pitch-amount"
                  type="number"
                  min={0}
                  step={500_000}
                  value={agreedAmount}
                  onChange={(e) => setAgreedAmount(e.target.value)}
                  hasError={Boolean(fieldErrors.agreedAmount)}
                  aria-describedby={
                    fieldErrors.agreedAmount
                      ? "pitch-amount-preview pitch-amount-error"
                      : "pitch-amount-preview"
                  }
                  className="mt-1.5 min-h-11 font-mono tabular-nums sm:min-h-10"
                />
                {numericAmount < 100_000 && (
                  <p className="mt-1 text-xs text-ink-muted">
                    Minimum Rp100.000 required to submit (Rp0 allowed for
                    private drafts).
                  </p>
                )}
                {campaign.totalBudget > 0 &&
                  numericAmount > campaign.totalBudget && (
                    <p className="mt-1 text-xs font-medium text-warning">
                      Exceeds campaign budget of{" "}
                      <span className="font-mono tabular-nums">
                        {formatIDR(campaign.totalBudget)}
                      </span>
                      .
                    </p>
                  )}
                {fieldErrors.agreedAmount && (
                  <p
                    id="pitch-amount-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-danger"
                  >
                    {fieldErrors.agreedAmount}
                  </p>
                )}

                {rateCardEntries.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-ink-muted">Rate card:</span>
                    {rateCardEntries.map(([key, amount]) => {
                      const isSelected = numericAmount === amount;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setAgreedAmount(String(amount))}
                          className={`min-h-9 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                            isSelected
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink"
                          }`}
                        >
                          {formatRateCardLabel(key)}:{" "}
                          <span className="font-mono tabular-nums">
                            {formatIDR(amount)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </form>
          </div>
        </>
      )}
    </ModalDialog>
  );
}
