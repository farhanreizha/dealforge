"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Lock,
  RotateCcw,
  Save,
  Send,
  XCircle,
} from "lucide-react";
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

  // Creator edit state (draft / returned)
  const [title, setTitle] = useState(initialTitle);
  const [pitchSummary, setPitchSummary] = useState(initialSummary);
  const [agreedAmount, setAgreedAmount] = useState(String(initialAmount));

  // Reviewer state (submitted)
  const [reviewReason, setReviewReason] = useState("");
  const [lockAmount, setLockAmount] = useState(String(initialAmount));

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canCreatorEdit =
    isCreatorOwner &&
    userRole === "creator" &&
    (status === "draft" || status === "returned");

  const canReview =
    status === "submitted" &&
    (userRole === "campaign_manager" || userRole === "brand_admin");

  const canLockDeal = status === "submitted" && userRole === "brand_admin";

  if (!canCreatorEdit && !canReview) {
    return returnReason && status === "returned" ? (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <p className="flex items-center gap-1.5 font-semibold">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          Returned for Revision
        </p>
        <p className="mt-1">{returnReason}</p>
      </div>
    ) : null;
  }

  async function handleCreatorSave(mode: "draft" | "submitted") {
    setBusyAction(mode);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/deals/${dealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          title,
          pitchSummary,
          agreedAmount: Number(agreedAmount) || 0,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
      };
      if (!res.ok) {
        const firstDetail = data.details
          ? Object.values(data.details).flat()[0]
          : null;
        setError(firstDetail ?? data.error ?? "Failed to update pitch");
        return;
      }
      setSuccess(
        mode === "submitted"
          ? "Pitch submitted with refreshed Media Kit snapshot."
          : "Draft saved."
      );
      router.refresh();
    } catch {
      setError("Network error while updating pitch");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleReview(decision: "returned" | "rejected" | "active") {
    setBusyAction(decision);
    setError(null);
    setSuccess(null);

    try {
      const payload =
        decision === "active"
          ? { decision, agreedAmount: Number(lockAmount) || initialAmount }
          : { decision, returnReason: reviewReason };

      const res = await fetch(`/api/deals/${dealId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
        document?: { docNumber: string } | null;
      };

      if (!res.ok) {
        const firstDetail = data.details
          ? Object.values(data.details).flat()[0]
          : null;
        setError(firstDetail ?? data.error ?? "Review action failed");
        return;
      }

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
    } catch {
      setError("Network error while submitting review");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm">
      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {success}
        </div>
      )}

      {canCreatorEdit && (
        <div className="space-y-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {status === "returned"
                ? "Revise & Resubmit Pitch"
                : "Edit Draft Pitch"}
            </h2>
            <p className="text-xs text-slate-500">
              Update your proposal details and submit when ready for review.
            </p>
          </div>

          {returnReason && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                Reviewer Feedback:
              </p>
              <p className="mt-1">{returnReason}</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Pitch Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Proposed Value (IDR)
              </label>
              <input
                type="number"
                min={0}
                step={500000}
                value={agreedAmount}
                onChange={(e) => setAgreedAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Pitch Summary
            </label>
            <textarea
              rows={3}
              value={pitchSummary}
              onChange={(e) => setPitchSummary(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleCreatorSave("draft")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {busyAction === "draft" ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleCreatorSave("submitted")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {busyAction === "submitted"
                ? "Submitting..."
                : status === "returned"
                  ? "Resubmit Pitch"
                  : "Submit Pitch"}
            </button>
          </div>
        </div>
      )}

      {canReview && (
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Pitch Review & Negotiation
            </h2>
            <p className="text-xs text-slate-500">
              Return this pitch for creator revision, reject it, or lock the deal to
              automatically issue a verifiable MoU.
            </p>
          </div>

          {canLockDeal && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold text-emerald-900">
                    Final Agreed Value (IDR)
                  </label>
                  <input
                    type="number"
                    min={100000}
                    step={500000}
                    value={lockAmount}
                    onChange={(e) => setLockAmount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleReview("active")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Lock className="h-3.5 w-3.5" />
                  {busyAction === "active"
                    ? "Locking Deal..."
                    : "Approve & Lock Deal (Issue MoU)"}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Revision / Rejection Note (required when returning to creator)
            </label>
            <textarea
              rows={2}
              placeholder="e.g., Please revise proposed rate to Rp15,000,000 and add 1 Instagram Story deliverable."
              value={reviewReason}
              onChange={(e) => setReviewReason(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleReview("returned")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {busyAction === "returned"
                  ? "Returning..."
                  : "Return for Revision"}
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleReview("rejected")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                {busyAction === "rejected" ? "Rejecting..." : "Reject Pitch"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
