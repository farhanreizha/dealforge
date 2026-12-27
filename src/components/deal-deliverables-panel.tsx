"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  MessageSquarePlus,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Video,
  X,
} from "lucide-react";
import { DeliverableStatusBadge } from "@/components/status-badge";
import {
  DELIVERABLE_TYPES,
  type DealStatus,
  type DeliverableStatus,
  type DeliverableType,
  type UserRole,
} from "@/server/db/schema";

export interface RevisionNoteItem {
  id: string;
  deliverableId: string;
  authorName: string;
  timestampRef: string;
  comment: string;
  isResolved: boolean;
  createdAt: string;
}

export interface DeliverableItem {
  id: string;
  dealId: string;
  type: DeliverableType;
  title: string;
  description: string;
  draftUrl: string | null;
  liveUrl: string | null;
  status: DeliverableStatus;
  dueDate: string;
  notes: RevisionNoteItem[];
}

interface Props {
  dealId: string;
  dealStatus: DealStatus;
  userRole: UserRole;
  isCreatorOwner: boolean;
  deliverables: DeliverableItem[];
}

const DELIVERABLE_TYPE_LABELS: Record<DeliverableType, string> = {
  youtube_video: "YouTube Video",
  reels: "Instagram Reels",
  tiktok: "TikTok Video",
  story: "Instagram Story",
  blog: "Blog / Article",
};

export function DealDeliverablesPanel({
  dealId,
  dealStatus,
  userRole,
  isCreatorOwner,
  deliverables,
}: Props) {
  const router = useRouter();
  const isReviewer =
    userRole === "campaign_manager" || userRole === "brand_admin";
  const isActive = dealStatus === "active";

  const [showAddForm, setShowAddForm] = useState(false);
  const [newType, setNewType] = useState<DeliverableType>("youtube_video");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newDueDate, setNewDueDate] = useState(() =>
    new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10)
  );

  // Edit deliverable state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editType, setEditType] = useState<DeliverableType>("youtube_video");
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDueDate, setEditDueDate] = useState("");

  // Per-deliverable URL inputs
  const [draftUrls, setDraftUrls] = useState<Record<string, string>>({});
  const [liveUrls, setLiveUrls] = useState<Record<string, string>>({});

  // Per-deliverable revision note inputs
  const [noteTimestamps, setNoteTimestamps] = useState<Record<string, string>>(
    {}
  );
  const [noteComments, setNoteComments] = useState<Record<string, string>>({});

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function extractError(data: {
    error?: string;
    details?: Record<string, string[]>;
  }): string {
    const firstDetail = data.details
      ? Object.values(data.details).flat()[0]
      : null;
    return firstDetail ?? data.error ?? "Request failed";
  }

  async function handleCreateDeliverable(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey("create");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/deals/${dealId}/deliverables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: newType,
          title: newTitle,
          description: newDescription,
          dueDate: newDueDate,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
      };
      if (!res.ok) {
        setError(extractError(data));
        return;
      }
      setShowAddForm(false);
      setNewTitle("");
      setNewDescription("");
      setNotice("Deliverable added to deal.");
      router.refresh();
    } catch {
      setError("Network error while creating deliverable");
    } finally {
      setBusyKey(null);
    }
  }

  function startEdit(del: DeliverableItem) {
    setEditingId(del.id);
    setEditType(del.type);
    setEditTitle(del.title);
    setEditDescription(del.description);
    setEditDueDate(del.dueDate);
    setError(null);
  }

  async function handleSaveEdit(deliverableId: string) {
    setBusyKey(`edit:${deliverableId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/deliverables/${deliverableId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: editType,
          title: editTitle,
          description: editDescription,
          dueDate: editDueDate,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
      };
      if (!res.ok) {
        setError(extractError(data));
        return;
      }
      setEditingId(null);
      setNotice("Deliverable updated.");
      router.refresh();
    } catch {
      setError("Network error while updating deliverable");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSubmitUrl(
    del: DeliverableItem,
    kind: "draft" | "live"
  ) {
    const urlValue =
      kind === "draft"
        ? (draftUrls[del.id] ?? del.draftUrl ?? "").trim()
        : (liveUrls[del.id] ?? del.liveUrl ?? "").trim();

    setBusyKey(`${kind}:${del.id}`);
    setError(null);
    setNotice(null);
    try {
      const payload =
        kind === "draft"
          ? { kind: "draft", draftUrl: urlValue }
          : { kind: "live", liveUrl: urlValue };

      const res = await fetch(`/api/deliverables/${del.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
      };
      if (!res.ok) {
        setError(extractError(data));
        return;
      }
      setNotice(
        kind === "draft"
          ? `Draft submitted for "${del.title}".`
          : `Live proof URL submitted for "${del.title}".`
      );
      router.refresh();
    } catch {
      setError("Network error while submitting URL");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleReviewAction(
    del: DeliverableItem,
    action: "request_revision" | "approve" | "verify_live"
  ) {
    setBusyKey(`${action}:${del.id}`);
    setError(null);
    setNotice(null);
    try {
      const payload =
        action === "request_revision"
          ? {
              action,
              timestampRef: (noteTimestamps[del.id] ?? "00:00").trim() || "00:00",
              comment: (noteComments[del.id] ?? "").trim(),
            }
          : { action };

      const res = await fetch(`/api/deliverables/${del.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
        dealAdvancedToFinance?: boolean;
      };
      if (!res.ok) {
        setError(extractError(data));
        return;
      }

      if (action === "request_revision") {
        setNoteComments((prev) => ({ ...prev, [del.id]: "" }));
        setNotice(`Revision requested on "${del.title}".`);
      } else if (action === "approve") {
        setNotice(`Draft approved for "${del.title}". Creator can now publish live.`);
      } else if (data.dealAdvancedToFinance) {
        setNotice(
          "All deliverables are live verified! Deal automatically transitioned to Ready for Finance and payout has been queued."
        );
      } else {
        setNotice(`Live proof verified for "${del.title}".`);
      }
      router.refresh();
    } catch {
      setError("Network error while reviewing deliverable");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleAddExtraNote(del: DeliverableItem) {
    setBusyKey(`note:${del.id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/deliverables/${del.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timestampRef: (noteTimestamps[del.id] ?? "00:00").trim() || "00:00",
          comment: (noteComments[del.id] ?? "").trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
      };
      if (!res.ok) {
        setError(extractError(data));
        return;
      }
      setNoteComments((prev) => ({ ...prev, [del.id]: "" }));
      setNotice("Timestamped revision note added.");
      router.refresh();
    } catch {
      setError("Network error while adding note");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleNote(note: RevisionNoteItem) {
    setBusyKey(`toggle:${note.id}`);
    setError(null);
    try {
      const res = await fetch(`/api/revision-notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isResolved: !note.isResolved }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to update revision note");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while updating note");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Video className="h-4 w-4 text-indigo-600" />
          Deliverables & Timestamped Revision Notes ({deliverables.length})
        </h2>
        {isReviewer && isActive && (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {showAddForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                Cancel
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add Deliverable
              </>
            )}
          </button>
        )}
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {showAddForm && isReviewer && isActive && (
        <form
          onSubmit={handleCreateDeliverable}
          className="mt-4 space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4"
        >
          <p className="text-xs font-bold text-indigo-900">New Deliverable</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Type
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as DeliverableType)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              >
                {DELIVERABLE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {DELIVERABLE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Title
              </label>
              <input
                required
                placeholder="e.g., Dedicated YouTube Review (8-12m)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Due Date
              </label>
              <input
                required
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Brief / Requirements
            </label>
            <input
              placeholder="Key talking points, CTA link, or aspect ratio notes..."
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busyKey === "create"}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {busyKey === "create" ? "Adding..." : "Save Deliverable"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 space-y-4">
        {deliverables.length === 0 ? (
          <p className="text-sm text-slate-500">
            No deliverables yet.{" "}
            {isActive
              ? "Campaign Manager or Brand Admin can add deliverables above."
              : "Deliverables will be managed once the deal is locked and active."}
          </p>
        ) : (
          deliverables.map((del) => {
            const unresolvedCount = del.notes.filter((n) => !n.isResolved).length;
            const isEditingThis = editingId === del.id;
            const canToggleNotes = isActive && (isCreatorOwner || isReviewer);

            return (
              <div
                key={del.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                {isEditingThis ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <select
                        value={editType}
                        onChange={(e) =>
                          setEditType(e.target.value as DeliverableType)
                        }
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      >
                        {DELIVERABLE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {DELIVERABLE_TYPE_LABELS[t]}
                          </option>
                        ))}
                      </select>
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="date"
                        value={editDueDate}
                        onChange={(e) => setEditDueDate(e.target.value)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <input
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Description..."
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `edit:${del.id}`}
                        onClick={() => handleSaveEdit(del.id)}
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        {busyKey === `edit:${del.id}` ? "Saving..." : "Save"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                          {DELIVERABLE_TYPE_LABELS[del.type]}
                        </span>
                        <p className="text-sm font-semibold text-slate-900">
                          {del.title}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {del.description || "No additional notes"} · Due:{" "}
                        {del.dueDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <DeliverableStatusBadge status={del.status} />
                      {isReviewer &&
                        isActive &&
                        del.status !== "live_verified" && (
                          <button
                            type="button"
                            onClick={() => startEdit(del)}
                            title="Edit deliverable"
                            className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                    </div>
                  </div>
                )}

                {/* Existing Draft / Live links */}
                {(del.draftUrl || del.liveUrl) && (
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    {del.draftUrl && (
                      <a
                        href={del.draftUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-200"
                      >
                        Draft Link <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {del.liveUrl && (
                      <a
                        href={del.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        Live Proof <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                {/* Timestamped Revision Notes */}
                {del.notes.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-slate-600">
                      Timestamped Revision Notes ({del.notes.length})
                      {unresolvedCount > 0 && (
                        <span className="ml-1.5 text-amber-700">
                          · {unresolvedCount} open
                        </span>
                      )}
                    </p>
                    {del.notes.map((note) => (
                      <div
                        key={note.id}
                        className={`flex items-start gap-2.5 rounded-lg border p-2.5 text-xs ${
                          note.isResolved
                            ? "border-emerald-200 bg-emerald-50/50 text-slate-600"
                            : "border-amber-200 bg-amber-50/60 text-slate-800"
                        }`}
                      >
                        {canToggleNotes && (
                          <button
                            type="button"
                            disabled={busyKey === `toggle:${note.id}`}
                            onClick={() => handleToggleNote(note)}
                            title={
                              note.isResolved
                                ? "Mark as open"
                                : "Mark as resolved"
                            }
                            className="mt-0.5 shrink-0 text-slate-500 hover:text-emerald-600 disabled:opacity-50"
                          >
                            {note.isResolved ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <Circle className="h-4 w-4 text-amber-600" />
                            )}
                          </button>
                        )}
                        <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                          {note.timestampRef}
                        </span>
                        <div className="flex-1">
                          <p className={note.isResolved ? "line-through" : ""}>
                            {note.comment}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            — {note.authorName} ·{" "}
                            {note.isResolved ? "Resolved" : "Open"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* CREATOR ACTIONS */}
                {isCreatorOwner &&
                  isActive &&
                  (del.status === "pending" ||
                    del.status === "revision_requested") && (
                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                      <label className="block text-xs font-medium text-slate-700">
                        {del.status === "revision_requested"
                          ? "Resubmit Revised Draft URL"
                          : "Submit Draft URL (Google Drive / Frame.io / Unlisted YouTube)"}
                      </label>
                      {del.status === "revision_requested" &&
                        unresolvedCount > 0 && (
                          <p className="text-[11px] text-amber-700">
                            Check off all {unresolvedCount} open revision note(s)
                            above before resubmitting.
                          </p>
                        )}
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="url"
                          placeholder="https://drive.google.com/file/d/..."
                          value={draftUrls[del.id] ?? del.draftUrl ?? ""}
                          onChange={(e) =>
                            setDraftUrls((prev) => ({
                              ...prev,
                              [del.id]: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[220px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={
                            busyKey === `draft:${del.id}` ||
                            (del.status === "revision_requested" &&
                              unresolvedCount > 0)
                          }
                          onClick={() => handleSubmitUrl(del, "draft")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {busyKey === `draft:${del.id}`
                            ? "Submitting..."
                            : del.status === "revision_requested"
                              ? "Resubmit Draft"
                              : "Submit Draft"}
                        </button>
                      </div>
                    </div>
                  )}

                {isCreatorOwner && isActive && del.status === "approved" && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                    <label className="block text-xs font-medium text-emerald-800">
                      Draft Approved! Submit Published Live Proof URL
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="url"
                        placeholder="https://youtube.com/watch?v=..."
                        value={liveUrls[del.id] ?? del.liveUrl ?? ""}
                        onChange={(e) =>
                          setLiveUrls((prev) => ({
                            ...prev,
                            [del.id]: e.target.value,
                          }))
                        }
                        className="flex-1 min-w-[220px] rounded-xl border border-emerald-200 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={busyKey === `live:${del.id}`}
                        onClick={() => handleSubmitUrl(del, "live")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {busyKey === `live:${del.id}`
                          ? "Saving..."
                          : del.liveUrl
                            ? "Update Live URL"
                            : "Submit Live Proof"}
                      </button>
                    </div>
                  </div>
                )}

                {/* REVIEWER ACTIONS */}
                {isReviewer && isActive && del.status === "in_review" && (
                  <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Reviewer Actions
                      </span>
                      <button
                        type="button"
                        disabled={busyKey === `approve:${del.id}`}
                        onClick={() => handleReviewAction(del, "approve")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {busyKey === `approve:${del.id}`
                          ? "Approving..."
                          : "Approve Draft"}
                      </button>
                    </div>

                    <div className="rounded-xl bg-amber-50/70 p-3">
                      <p className="text-[11px] font-semibold text-amber-900">
                        Or Request Revision with Timestamped Note
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <input
                          placeholder="01:15"
                          value={noteTimestamps[del.id] ?? "00:00"}
                          onChange={(e) =>
                            setNoteTimestamps((prev) => ({
                              ...prev,
                              [del.id]: e.target.value,
                            }))
                          }
                          className="w-24 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 font-mono text-xs"
                        />
                        <input
                          placeholder="Describe the exact edit needed at this timestamp..."
                          value={noteComments[del.id] ?? ""}
                          onChange={(e) =>
                            setNoteComments((prev) => ({
                              ...prev,
                              [del.id]: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[200px] rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busyKey === `request_revision:${del.id}`}
                          onClick={() =>
                            handleReviewAction(del, "request_revision")
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          {busyKey === `request_revision:${del.id}`
                            ? "Sending..."
                            : "Request Revision"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {isReviewer &&
                  isActive &&
                  del.status === "revision_requested" && (
                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <p className="text-[11px] font-semibold text-slate-600">
                        Add Another Timestamped Note
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        <input
                          placeholder="02:30"
                          value={noteTimestamps[del.id] ?? "00:00"}
                          onChange={(e) =>
                            setNoteTimestamps((prev) => ({
                              ...prev,
                              [del.id]: e.target.value,
                            }))
                          }
                          className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs"
                        />
                        <input
                          placeholder="Additional revision feedback..."
                          value={noteComments[del.id] ?? ""}
                          onChange={(e) =>
                            setNoteComments((prev) => ({
                              ...prev,
                              [del.id]: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busyKey === `note:${del.id}`}
                          onClick={() => handleAddExtraNote(del)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          {busyKey === `note:${del.id}` ? "Adding..." : "Add Note"}
                        </button>
                      </div>
                    </div>
                  )}

                {isReviewer && isActive && del.status === "approved" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <p className="text-xs text-slate-600">
                      {del.liveUrl
                        ? "Live proof URL submitted. Verify to complete this deliverable."
                        : "Waiting for Creator to submit published Live Proof URL."}
                    </p>
                    <button
                      type="button"
                      disabled={!del.liveUrl || busyKey === `verify_live:${del.id}`}
                      onClick={() => handleReviewAction(del, "verify_live")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {busyKey === `verify_live:${del.id}`
                        ? "Verifying..."
                        : "Verify Live Proof"}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
