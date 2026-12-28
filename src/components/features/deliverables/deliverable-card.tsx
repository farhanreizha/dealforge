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
  Badge,
  Button,
  DeliverableStatusBadge,
  ExternalLink,
  FormField,
  Input,
  Select,
  type ButtonVariant,
} from "@/components/ui";
import { RevisionNotesList } from "@/components/features/deliverables/revision-notes-list";
import type { DeliverableItem } from "@/components/features/deliverables/types";
import {
  useAddRevisionNoteMutation,
  useReviewDeliverableMutation,
  useSubmitDeliverableUrlMutation,
  useUpdateDeliverableMutation,
} from "@/hooks/use-deliverable-mutations";
import { extractErrorMessage, extractFieldErrors } from "@/lib/client-api";
import { formatShortDate } from "@/lib/format";
import {
  DELIVERABLE_TYPE_LABELS,
  DELIVERABLE_TYPE_OPTIONS,
} from "@/lib/labels";
import type { DeliverableType } from "@/server/db/schema";

interface TimestampNoteFormProps {
  idPrefix: string;
  heading: string;
  headingTone?: "warning" | "neutral";
  timestamp: string;
  comment: string;
  onTimestampChange: (value: string) => void;
  onCommentChange: (value: string) => void;
  placeholder: string;
  timestampPlaceholder: string;
  submitLabel: string;
  loadingText: string;
  loading: boolean;
  buttonVariant: ButtonVariant;
  inputBorderClass?: string;
  onSubmit: () => void;
}

function TimestampNoteForm({
  idPrefix,
  heading,
  headingTone = "neutral",
  timestamp,
  comment,
  onTimestampChange,
  onCommentChange,
  placeholder,
  timestampPlaceholder,
  submitLabel,
  loadingText,
  loading,
  buttonVariant,
  inputBorderClass,
  onSubmit,
}: TimestampNoteFormProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!comment.trim()) return;
        onSubmit();
      }}
      className="space-y-2"
    >
      <p
        className={
          headingTone === "warning"
            ? "text-xs font-semibold text-warning"
            : "text-xs font-semibold text-ink-secondary"
        }
      >
        {heading}
      </p>
      <div className="flex flex-wrap gap-2">
        <Input
          id={`${idPrefix}-timestamp`}
          aria-label="Timestamp (MM:SS)"
          placeholder={timestampPlaceholder}
          value={timestamp}
          onChange={(e) => onTimestampChange(e.target.value)}
          className={`w-24 py-2 font-mono text-xs ${inputBorderClass ?? ""}`}
        />
        <Input
          id={`${idPrefix}-comment`}
          aria-label="Revision feedback comment"
          placeholder={placeholder}
          value={comment}
          onChange={(e) => onCommentChange(e.target.value)}
          className={`min-w-[200px] flex-1 py-2 text-xs ${inputBorderClass ?? ""}`}
        />
        <Button
          type="submit"
          variant={buttonVariant}
          size="sm"
          disabled={!comment.trim()}
          loading={loading}
          loadingText={loadingText}
        >
          <MessageSquarePlus aria-hidden="true" className="h-3.5 w-3.5" />
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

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
  const [editFieldErrors, setEditFieldErrors] = useState<
    Record<string, string>
  >({});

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
    setEditFieldErrors({});
    setIsEditing(true);
  }

  async function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEditFieldErrors({});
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
      setEditFieldErrors(extractFieldErrors(err));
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
        <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField
              id={`edit-type-${del.id}`}
              label="Type"
              error={editFieldErrors.type}
            >
              <Select
                id={`edit-type-${del.id}`}
                value={editType}
                hasError={Boolean(editFieldErrors.type)}
                onChange={(e) => setEditType(e.target.value as DeliverableType)}
                className="py-2 text-xs"
              >
                {DELIVERABLE_TYPE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {DELIVERABLE_TYPE_LABELS[option]}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              id={`edit-title-${del.id}`}
              label="Title"
              required
              error={editFieldErrors.title}
            >
              <Input
                id={`edit-title-${del.id}`}
                required
                hasError={Boolean(editFieldErrors.title)}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="py-2 text-xs"
              />
            </FormField>

            <FormField
              id={`edit-due-${del.id}`}
              label="Due Date"
              required
              error={editFieldErrors.dueDate}
            >
              <Input
                id={`edit-due-${del.id}`}
                required
                type="date"
                hasError={Boolean(editFieldErrors.dueDate)}
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                className="py-2 text-xs"
              />
            </FormField>
          </div>

          <FormField
            id={`edit-desc-${del.id}`}
            label="Brief / Requirements"
            error={editFieldErrors.description}
          >
            <Input
              id={`edit-desc-${del.id}`}
              hasError={Boolean(editFieldErrors.description)}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Key talking points, CTA link, or aspect ratio notes..."
              className="py-2 text-xs"
            />
          </FormField>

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
              type="submit"
              variant="primary"
              size="sm"
              loading={updateMutation.isPending}
              loadingText="Saving..."
            >
              Save
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral" size="sm" className="uppercase tracking-wide">
                {DELIVERABLE_TYPE_LABELS[del.type]}
              </Badge>
              <h3 className="font-display text-sm font-bold text-ink">
                {del.title}
              </h3>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              {del.description || "No additional notes"} · Due{" "}
              <span className="font-mono tabular-nums text-ink-secondary">
                {formatShortDate(del.dueDate)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <DeliverableStatusBadge status={del.status} />
            {isReviewer && isActiveDeal && del.status !== "live_verified" && (
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={`Edit deliverable ${del.title}`}
                onClick={startEdit}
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
              className="min-h-11 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-ink-secondary hover:border-border-strong hover:text-ink hover:no-underline sm:min-h-9"
            >
              Draft Link
            </ExternalLink>
          )}
          {del.liveUrl && (
            <ExternalLink
              href={del.liveUrl}
              className="min-h-11 rounded-lg border border-verified-border bg-verified-soft px-3 py-1.5 text-verified hover:opacity-90 hover:no-underline sm:min-h-9"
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
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draftUrl.trim()) return;
              void handleSubmitUrl("draft");
            }}
            className="mt-3 space-y-2 border-t border-border pt-3"
          >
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
                Check off all {unresolvedCount} open revision{" "}
                {unresolvedCount === 1 ? "note" : "notes"} above before
                resubmitting.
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
                type="submit"
                variant="primary"
                size="sm"
                loading={pendingSubmitKind === "draft"}
                loadingText="Submitting..."
                disabled={
                  !draftUrl.trim() ||
                  (del.status === "revision_requested" && unresolvedCount > 0)
                }
              >
                <Send aria-hidden="true" className="h-3.5 w-3.5" />
                {del.status === "revision_requested"
                  ? "Resubmit Draft"
                  : "Submit Draft"}
              </Button>
            </div>
          </form>
        )}

      {isCreatorOwner && isActiveDeal && del.status === "approved" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!liveUrl.trim()) return;
            void handleSubmitUrl("live");
          }}
          className="mt-3 space-y-2 border-t border-border pt-3"
        >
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
              type="submit"
              variant="verified"
              size="sm"
              disabled={!liveUrl.trim()}
              loading={pendingSubmitKind === "live"}
              loadingText="Saving..."
            >
              <Send aria-hidden="true" className="h-3.5 w-3.5" />
              {del.liveUrl ? "Update Live URL" : "Submit Live Proof"}
            </Button>
          </div>
        </form>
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
            <TimestampNoteForm
              idPrefix={`revision-${del.id}`}
              heading="Or Request Revision with Timestamped Note"
              headingTone="warning"
              timestamp={noteTimestamp}
              comment={noteComment}
              onTimestampChange={setNoteTimestamp}
              onCommentChange={setNoteComment}
              timestampPlaceholder="01:15"
              placeholder="Describe the exact edit needed at this timestamp..."
              submitLabel="Request Revision"
              loadingText="Sending..."
              loading={pendingReviewAction === "request_revision"}
              buttonVariant="warning"
              inputBorderClass="border-warning-border"
              onSubmit={() => void handleReviewAction("request_revision")}
            />
          </div>
        </div>
      )}

      {isReviewer && isActiveDeal && del.status === "revision_requested" && (
        <div className="mt-3 border-t border-border pt-3">
          <TimestampNoteForm
            idPrefix={`extra-note-${del.id}`}
            heading="Add Another Timestamped Note"
            timestamp={noteTimestamp}
            comment={noteComment}
            onTimestampChange={setNoteTimestamp}
            onCommentChange={setNoteComment}
            timestampPlaceholder="02:30"
            placeholder="Additional revision feedback..."
            submitLabel="Add Note"
            loadingText="Adding..."
            loading={addNoteMutation.isPending}
            buttonVariant="secondary"
            onSubmit={() => void handleAddExtraNote()}
          />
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
