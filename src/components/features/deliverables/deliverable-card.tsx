"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  MessageSquarePlus,
  Pencil,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  Button,
  DeliverableStatusBadge,
  ExternalLink,
  Input,
  Select,
} from "@/components/ui";
import { RevisionNotesList } from "@/components/features/deliverables/revision-notes-list";
import type { DeliverableItem } from "@/components/features/deliverables/types";
import {
  useAddRevisionNoteMutation,
  useReviewDeliverableMutation,
  useSubmitDeliverableUrlMutation,
  useUpdateDeliverableMutation,
} from "@/hooks/use-deliverable-mutations";
import { extractErrorMessage } from "@/lib/client-api";
import { formatShortDate } from "@/lib/format";
import {
  DELIVERABLE_TYPE_LABELS,
  DELIVERABLE_TYPE_OPTIONS,
} from "@/lib/labels";
import type { DeliverableType } from "@/server/db/schema";

interface DeliverableCardProps {
  deliverable: DeliverableItem;
  isActiveDeal: boolean;
  isReviewer: boolean;
  isCreatorOwner: boolean;
  onSuccess: (notice?: string) => void;
  onError: (message: string) => void;
}

export function DeliverableCard({
  deliverable: del,
  isActiveDeal,
  isReviewer,
  isCreatorOwner,
  onSuccess,
  onError,
}: DeliverableCardProps) {
  const updateMutation = useUpdateDeliverableMutation();
  const submitUrlMutation = useSubmitDeliverableUrlMutation();
  const reviewMutation = useReviewDeliverableMutation();
  const addNoteMutation = useAddRevisionNoteMutation();

  const [isEditing, setIsEditing] = useState(false);
  const [editType, setEditType] = useState<DeliverableType>(del.type);
  const [editTitle, setEditTitle] = useState(del.title);
  const [editDescription, setEditDescription] = useState(del.description);
  const [editDueDate, setEditDueDate] = useState(del.dueDate);

  const [draftUrl, setDraftUrl] = useState(del.draftUrl ?? "");
  const [liveUrl, setLiveUrl] = useState(del.liveUrl ?? "");
  const [noteTimestamp, setNoteTimestamp] = useState("00:00");
  const [noteComment, setNoteComment] = useState("");

  useEffect(() => {
    setDraftUrl(del.draftUrl ?? "");
    setLiveUrl(del.liveUrl ?? "");
  }, [del.draftUrl, del.liveUrl]);

  const unresolvedCount = del.notes.filter((note) => !note.isResolved).length;
  const canToggleNotes =
    isActiveDeal &&
    (del.status === "in_review" || del.status === "revision_requested") &&
    (isCreatorOwner || isReviewer);

  function startEdit() {
    setEditType(del.type);
    setEditTitle(del.title);
    setEditDescription(del.description);
    setEditDueDate(del.dueDate);
    setIsEditing(true);
  }

  async function handleSaveEdit() {
    try {
      await updateMutation.mutateAsync({
        deliverableId: del.id,
        type: editType,
        title: editTitle,
        description: editDescription,
        dueDate: editDueDate,
      });
      setIsEditing(false);
      onSuccess("Deliverable updated.");
    } catch (err) {
      onError(extractErrorMessage(err, "Failed to update deliverable."));
    }
  }

  async function handleSubmitUrl(kind: "draft" | "live") {
    try {
      if (kind === "draft") {
        await submitUrlMutation.mutateAsync({
          deliverableId: del.id,
          kind: "draft",
          draftUrl: draftUrl.trim(),
        });
        onSuccess(`Draft submitted for "${del.title}".`);
      } else {
        await submitUrlMutation.mutateAsync({
          deliverableId: del.id,
          kind: "live",
          liveUrl: liveUrl.trim(),
        });
        onSuccess(`Live proof URL submitted for "${del.title}".`);
      }
    } catch (err) {
      onError(extractErrorMessage(err, "Failed to submit deliverable URL."));
    }
  }

  async function handleReviewAction(
    action: "request_revision" | "approve" | "verify_live"
  ) {
    try {
      const data =
        action === "request_revision"
          ? await reviewMutation.mutateAsync({
              deliverableId: del.id,
              action: "request_revision",
              timestampRef: noteTimestamp.trim() || "00:00",
              comment: noteComment.trim(),
            })
          : await reviewMutation.mutateAsync({
              deliverableId: del.id,
              action,
            });

      if (action === "request_revision") {
        setNoteComment("");
        onSuccess(`Revision requested on "${del.title}".`);
      } else if (action === "approve") {
        onSuccess(
          `Draft approved for "${del.title}". Creator can now publish live.`
        );
      } else if (data.dealAdvancedToFinance) {
        onSuccess(
          "All deliverables are live verified! Deal automatically transitioned to Ready for Finance and payout has been queued."
        );
      } else {
        onSuccess(`Live proof verified for "${del.title}".`);
      }
    } catch (err) {
      onError(extractErrorMessage(err, "Failed to review deliverable."));
    }
  }

  async function handleAddExtraNote() {
    try {
      await addNoteMutation.mutateAsync({
        deliverableId: del.id,
        timestampRef: noteTimestamp.trim() || "00:00",
        comment: noteComment.trim(),
      });
      setNoteComment("");
      onSuccess("Timestamped revision note added.");
    } catch (err) {
      onError(extractErrorMessage(err, "Failed to add revision note."));
    }
  }

  const pendingReviewAction = reviewMutation.isPending
    ? (reviewMutation.variables?.action ?? null)
    : null;
  const pendingSubmitKind = submitUrlMutation.isPending
    ? (submitUrlMutation.variables?.kind ?? null)
    : null;

  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      {isEditing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Select
              aria-label="Deliverable type"
              value={editType}
              onChange={(e) => setEditType(e.target.value as DeliverableType)}
              className="py-2 text-xs"
            >
              {DELIVERABLE_TYPE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {DELIVERABLE_TYPE_LABELS[option]}
                </option>
              ))}
            </Select>
            <Input
              aria-label="Deliverable title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="py-2 text-xs"
            />
            <Input
              aria-label="Deliverable due date"
              type="date"
              value={editDueDate}
              onChange={(e) => setEditDueDate(e.target.value)}
              className="py-2 text-xs"
            />
          </div>
          <Input
            aria-label="Deliverable description"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            placeholder="Description..."
            className="py-2 text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={updateMutation.isPending}
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={updateMutation.isPending}
              loadingText="Saving..."
              onClick={() => void handleSaveEdit()}
            >
              Save
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-border bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                {DELIVERABLE_TYPE_LABELS[del.type]}
              </span>
              <h3 className="font-display text-sm font-bold text-ink">
                {del.title}
              </h3>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              {del.description || "No additional notes"} · Due{" "}
              {formatShortDate(del.dueDate)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <DeliverableStatusBadge status={del.status} />
            {isReviewer && isActiveDeal && del.status !== "live_verified" && (
              <Button
                variant="secondary"
                size="icon"
                aria-label={`Edit deliverable ${del.title}`}
                onClick={startEdit}
                className="min-h-9 min-w-9 rounded-lg p-1.5"
              >
                <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      )}

      {(del.draftUrl || del.liveUrl) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {del.draftUrl && (
            <ExternalLink
              href={del.draftUrl}
              className="rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-ink-secondary hover:border-border-strong hover:text-ink hover:no-underline"
            >
              Draft Link
            </ExternalLink>
          )}
          {del.liveUrl && (
            <ExternalLink
              href={del.liveUrl}
              className="rounded-lg border border-verified-border bg-verified-soft px-2.5 py-1.5 text-verified hover:opacity-90 hover:no-underline"
            >
              Live Proof
            </ExternalLink>
          )}
        </div>
      )}

      <RevisionNotesList
        notes={del.notes}
        canToggleNotes={canToggleNotes}
        onChanged={() => onSuccess()}
        onError={onError}
      />

      {isCreatorOwner &&
        isActiveDeal &&
        (del.status === "pending" || del.status === "revision_requested") && (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            <label
              htmlFor={`draft-url-${del.id}`}
              className="block text-xs font-semibold text-ink-secondary"
            >
              {del.status === "revision_requested"
                ? "Resubmit Revised Draft URL"
                : "Submit Draft URL (Google Drive / Frame.io / Unlisted YouTube)"}
            </label>
            {del.status === "revision_requested" && unresolvedCount > 0 && (
              <p className="text-xs font-medium text-warning">
                Check off all {unresolvedCount} open revision note(s) above
                before resubmitting.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Input
                id={`draft-url-${del.id}`}
                type="url"
                placeholder="https://drive.google.com/file/d/..."
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                className="min-w-[220px] flex-1 py-2 text-xs"
              />
              <Button
                variant="primary"
                size="sm"
                loading={pendingSubmitKind === "draft"}
                loadingText="Submitting..."
                disabled={
                  del.status === "revision_requested" && unresolvedCount > 0
                }
                onClick={() => void handleSubmitUrl("draft")}
              >
                <Send aria-hidden="true" className="h-3.5 w-3.5" />
                {del.status === "revision_requested"
                  ? "Resubmit Draft"
                  : "Submit Draft"}
              </Button>
            </div>
          </div>
        )}

      {isCreatorOwner && isActiveDeal && del.status === "approved" && (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <label
            htmlFor={`live-url-${del.id}`}
            className="block text-xs font-semibold text-verified"
          >
            Draft Approved — Submit Published Live Proof URL
          </label>
          <div className="flex flex-wrap gap-2">
            <Input
              id={`live-url-${del.id}`}
              type="url"
              placeholder="https://youtube.com/watch?v=..."
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              className="min-w-[220px] flex-1 border-verified-border py-2 text-xs"
            />
            <Button
              variant="verified"
              size="sm"
              loading={pendingSubmitKind === "live"}
              loadingText="Saving..."
              onClick={() => void handleSubmitUrl("live")}
            >
              <Send aria-hidden="true" className="h-3.5 w-3.5" />
              {del.liveUrl ? "Update Live URL" : "Submit Live Proof"}
            </Button>
          </div>
        </div>
      )}

      {isReviewer && isActiveDeal && del.status === "in_review" && (
        <div className="mt-3 space-y-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink-secondary">
              Reviewer Actions
            </span>
            <Button
              variant="verified"
              size="sm"
              loading={pendingReviewAction === "approve"}
              loadingText="Approving..."
              onClick={() => void handleReviewAction("approve")}
            >
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              Approve Draft
            </Button>
          </div>

          <div className="rounded-xl border border-warning-border bg-warning-soft/75 p-3">
            <p className="text-xs font-semibold text-warning">
              Or Request Revision with Timestamped Note
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Input
                aria-label="Revision timestamp"
                placeholder="01:15"
                value={noteTimestamp}
                onChange={(e) => setNoteTimestamp(e.target.value)}
                className="w-24 border-warning-border py-2 font-mono text-xs"
              />
              <Input
                aria-label="Revision feedback comment"
                placeholder="Describe the exact edit needed at this timestamp..."
                value={noteComment}
                onChange={(e) => setNoteComment(e.target.value)}
                className="min-w-[200px] flex-1 border-warning-border py-2 text-xs"
              />
              <Button
                variant="warning"
                size="sm"
                loading={pendingReviewAction === "request_revision"}
                loadingText="Sending..."
                onClick={() => void handleReviewAction("request_revision")}
              >
                <MessageSquarePlus aria-hidden="true" className="h-3.5 w-3.5" />
                Request Revision
              </Button>
            </div>
          </div>
        </div>
      )}

      {isReviewer && isActiveDeal && del.status === "revision_requested" && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs font-semibold text-ink-secondary">
            Add Another Timestamped Note
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Input
              aria-label="Additional note timestamp"
              placeholder="02:30"
              value={noteTimestamp}
              onChange={(e) => setNoteTimestamp(e.target.value)}
              className="w-24 py-2 font-mono text-xs"
            />
            <Input
              aria-label="Additional note comment"
              placeholder="Additional revision feedback..."
              value={noteComment}
              onChange={(e) => setNoteComment(e.target.value)}
              className="min-w-[200px] flex-1 py-2 text-xs"
            />
            <Button
              variant="secondary"
              size="sm"
              loading={addNoteMutation.isPending}
              loadingText="Adding..."
              onClick={() => void handleAddExtraNote()}
            >
              <MessageSquarePlus aria-hidden="true" className="h-3.5 w-3.5" />
              Add Note
            </Button>
          </div>
        </div>
      )}

      {isReviewer && isActiveDeal && del.status === "approved" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <p className="text-xs text-ink-secondary">
            {del.liveUrl
              ? "Live proof URL submitted. Verify to complete this deliverable."
              : "Waiting for Creator to submit published Live Proof URL."}
          </p>
          <Button
            variant="primary"
            size="sm"
            disabled={!del.liveUrl}
            loading={pendingReviewAction === "verify_live"}
            loadingText="Verifying..."
            onClick={() => void handleReviewAction("verify_live")}
          >
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
            Verify Live Proof
          </Button>
        </div>
      )}
    </article>
  );
}
