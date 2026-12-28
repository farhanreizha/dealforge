"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Lock,
  RotateCcw,
  Save,
  Send,
  XCircle,
} from "lucide-react";
import {
  AlertBanner,
  Button,
  FormField,
  Input,
  SurfaceCard,
  Textarea,
} from "@/components/ui";
import {
  useReviewDealMutation,
  useRevisePitchMutation,
} from "@/hooks/use-deal-mutations";
import { extractErrorMessage, extractFieldErrors } from "@/lib/client-api";
import type { DealStatus, UserRole } from "@/server/db/schema";

interface Props {
  dealId: string;
  status: DealStatus;
  title: string;
  pitchSummary: string;
  agreedAmount: number;
  returnReason: string | null;
  userRole: UserRole;
  isCreatorOwner: boolean;
}

export function DealReviewPanel({
  dealId,
  status,
  title: initialTitle,
  pitchSummary: initialSummary,
  agreedAmount: initialAmount,
  returnReason,
  userRole,
  isCreatorOwner,
}: Props) {
  const router = useRouter();
  const reviseMutation = useRevisePitchMutation();
  const reviewMutation = useReviewDealMutation();

  const [title, setTitle] = useState(initialTitle);
  const [pitchSummary, setPitchSummary] = useState(initialSummary);
  const [agreedAmount, setAgreedAmount] = useState(String(initialAmount));

  const [reviewReason, setReviewReason] = useState("");
  const [lockAmount, setLockAmount] = useState(String(initialAmount));

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  // Resync controlled inputs when server props refresh after mutations or navigation
  useEffect(() => {
    setTitle(initialTitle);
    setPitchSummary(initialSummary);
    setAgreedAmount(String(initialAmount));
    setLockAmount(String(initialAmount));
  }, [dealId, initialTitle, initialSummary, initialAmount]);

  const canCreatorEdit =
    isCreatorOwner &&
    userRole === "creator" &&
    (status === "draft" || status === "returned");

  const canReview =
    status === "submitted" &&
    (userRole === "campaign_manager" || userRole === "brand_admin");

  const canLockDeal = status === "submitted" && userRole === "brand_admin";

  const isBusy = reviseMutation.isPending || reviewMutation.isPending;
  const pendingCreatorMode = reviseMutation.isPending
    ? (reviseMutation.variables?.mode ?? null)
    : null;
  const pendingReviewDecision = reviewMutation.isPending
    ? (reviewMutation.variables?.decision ?? null)
    : null;

  async function handleCreatorSave(mode: "draft" | "submitted") {
    setError(null);
    setFieldErrors({});
    setSuccess(null);
    try {
      await reviseMutation.mutateAsync({
        dealId,
        mode,
        title,
        pitchSummary,
        agreedAmount: Number(agreedAmount) || 0,
      });
      setSuccess(
        mode === "submitted"
          ? "Pitch submitted with refreshed Media Kit snapshot."
          : "Draft saved."
      );
      router.refresh();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update pitch."));
      setFieldErrors(extractFieldErrors(err));
    }
  }

  async function handleReview(decision: "returned" | "rejected" | "active") {
    setError(null);
    setFieldErrors({});
    setSuccess(null);

    try {
      const data = await reviewMutation.mutateAsync({
        dealId,
        decision,
        agreedAmount:
          decision === "active"
            ? Number(lockAmount) || initialAmount
            : undefined,
        returnReason: decision === "active" ? undefined : reviewReason,
      });

      if (decision === "active") {
        setSuccess(
          data.document
            ? `Deal locked! MoU ${data.document.docNumber} has been automatically issued.`
            : "Deal locked and moved to Active."
        );
      } else if (decision === "returned") {
        setSuccess("Pitch returned to creator for revision.");
      } else {
        setSuccess("Pitch marked as rejected.");
      }
      router.refresh();
    } catch (err) {
      setError(extractErrorMessage(err, "Review action failed."));
      setFieldErrors(extractFieldErrors(err));
    }
  }

  if (!canCreatorEdit && !canReview) {
    const showReturnNotice = Boolean(returnReason && status === "returned");
    if (!success && !showReturnNotice) {
      return null;
    }

    return (
      <div className="space-y-3">
        {success && <AlertBanner tone="verified">{success}</AlertBanner>}
        {showReturnNotice && (
          <AlertBanner tone="warning">
            <p className="flex items-center gap-1.5 font-semibold">
              <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
              Returned for Revision
            </p>
            <p className="mt-1 font-normal">{returnReason}</p>
          </AlertBanner>
        )}
      </div>
    );
  }

  return (
    <SurfaceCard className="border-accent/30 shadow-sm">
      {error && (
        <AlertBanner tone="danger" className="mb-4">
          {error}
        </AlertBanner>
      )}
      {success && (
        <AlertBanner tone="verified" className="mb-4">
          {success}
        </AlertBanner>
      )}

      {canCreatorEdit && (
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              {status === "returned"
                ? "Revise & Resubmit Pitch"
                : "Edit Draft Pitch"}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Update your proposal details and submit when ready for review.
            </p>
          </div>

          {returnReason && (
            <AlertBanner tone="warning">
              <p className="flex items-center gap-1.5 font-semibold">
                <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                Reviewer Feedback
              </p>
              <p className="mt-1 font-normal">{returnReason}</p>
            </AlertBanner>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              id="deal-edit-title"
              label="Pitch Title"
              required
              error={fieldErrors.title}
            >
              <Input
                id="deal-edit-title"
                hasError={Boolean(fieldErrors.title)}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </FormField>

            <FormField
              id="deal-edit-amount"
              label="Proposed Value (IDR)"
              required
              error={fieldErrors.agreedAmount}
            >
              <Input
                id="deal-edit-amount"
                type="number"
                min={0}
                step={500_000}
                hasError={Boolean(fieldErrors.agreedAmount)}
                value={agreedAmount}
                onChange={(e) => setAgreedAmount(e.target.value)}
                className="font-mono tabular-nums"
              />
            </FormField>
          </div>

          <FormField
            id="deal-edit-summary"
            label="Pitch Summary"
            required
            error={fieldErrors.pitchSummary}
          >
            <Textarea
              id="deal-edit-summary"
              rows={3}
              hasError={Boolean(fieldErrors.pitchSummary)}
              value={pitchSummary}
              onChange={(e) => setPitchSummary(e.target.value)}
            />
          </FormField>

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              disabled={isBusy}
              loading={pendingCreatorMode === "draft"}
              loadingText="Saving..."
              onClick={() => void handleCreatorSave("draft")}
            >
              <Save aria-hidden="true" className="h-3.5 w-3.5" />
              Save Changes
            </Button>
            <Button
              variant="primary"
              disabled={isBusy}
              loading={pendingCreatorMode === "submitted"}
              loadingText="Submitting..."
              onClick={() => void handleCreatorSave("submitted")}
            >
              <Send aria-hidden="true" className="h-3.5 w-3.5" />
              {status === "returned" ? "Resubmit Pitch" : "Submit Pitch"}
            </Button>
          </div>
        </div>
      )}

      {canReview && (
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Pitch Review &amp; Negotiation
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Return this pitch for creator revision, reject it, or lock the
              deal to automatically issue a verifiable MoU.
            </p>
          </div>

          {canLockDeal && (
            <div className="rounded-xl border border-verified-border bg-verified-soft/70 p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <FormField
                  id="deal-lock-amount"
                  label="Final Agreed Value (IDR)"
                  error={fieldErrors.agreedAmount}
                  className="min-w-[200px] flex-1"
                >
                  <Input
                    id="deal-lock-amount"
                    type="number"
                    min={100_000}
                    step={500_000}
                    hasError={Boolean(fieldErrors.agreedAmount)}
                    value={lockAmount}
                    onChange={(e) => setLockAmount(e.target.value)}
                    className="border-verified-border font-mono tabular-nums"
                  />
                </FormField>
                <Button
                  variant="verified"
                  disabled={isBusy}
                  loading={pendingReviewDecision === "active"}
                  loadingText="Locking Deal..."
                  onClick={() => void handleReview("active")}
                >
                  <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                  Approve &amp; Lock Deal (Issue MoU)
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <FormField
              id="deal-review-reason"
              label="Revision / Rejection Note"
              hint="Required when returning a pitch to the creator."
              error={fieldErrors.returnReason}
            >
              <Textarea
                id="deal-review-reason"
                rows={2}
                placeholder="e.g., Please revise proposed rate to Rp15,000,000 and add 1 Instagram Story deliverable."
                hasError={Boolean(fieldErrors.returnReason)}
                value={reviewReason}
                onChange={(e) => setReviewReason(e.target.value)}
              />
            </FormField>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="warning"
                disabled={isBusy}
                loading={pendingReviewDecision === "returned"}
                loadingText="Returning..."
                onClick={() => void handleReview("returned")}
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Return for Revision
              </Button>
              <Button
                variant="danger"
                disabled={isBusy}
                loading={pendingReviewDecision === "rejected"}
                loadingText="Rejecting..."
                onClick={() => void handleReview("rejected")}
              >
                <XCircle aria-hidden="true" className="h-3.5 w-3.5" />
                Reject Pitch
              </Button>
            </div>
          </div>
        </div>
      )}
    </SurfaceCard>
  );
}
