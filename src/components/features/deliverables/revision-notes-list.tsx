"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { useToggleRevisionNoteMutation } from "@/hooks/use-deliverable-mutations";
import { extractErrorMessage } from "@/lib/client-api";
import type { RevisionNoteItem } from "@/components/features/deliverables/types";

interface RevisionNotesListProps {
  notes: RevisionNoteItem[];
  canToggleNotes: boolean;
  onChanged: () => void;
  onError: (message: string) => void;
}

export function RevisionNotesList({
  notes,
  canToggleNotes,
  onChanged,
  onError,
}: RevisionNotesListProps) {
  const toggleMutation = useToggleRevisionNoteMutation();

  if (notes.length === 0) return null;

  const unresolvedCount = notes.filter((note) => !note.isResolved).length;
  const togglingNoteId = toggleMutation.isPending
    ? (toggleMutation.variables?.noteId ?? null)
    : null;

  async function handleToggle(note: RevisionNoteItem) {
    try {
      await toggleMutation.mutateAsync({
        noteId: note.id,
        isResolved: !note.isResolved,
      });
      onChanged();
    } catch (err) {
      onError(extractErrorMessage(err, "Failed to update revision note."));
    }
  }

  return (
    <div className="mt-3 space-y-2 border-t border-border pt-3">
      <p className="text-xs font-semibold text-ink-secondary">
        Timestamped Revision Notes ({notes.length})
        {unresolvedCount > 0 && (
          <span className="ml-1.5 font-mono text-warning">
            · {unresolvedCount} open
          </span>
        )}
      </p>

      <ul className="space-y-2">
        {notes.map((note) => {
          const isToggling = togglingNoteId === note.id;
          return (
            <li
              key={note.id}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-xs ${
                note.isResolved
                  ? "border-verified-border bg-verified-soft/55 text-ink-secondary"
                  : "border-warning-border bg-warning-soft/75 text-ink"
              }`}
            >
              {canToggleNotes && (
                <button
                  type="button"
                  disabled={isToggling}
                  aria-pressed={note.isResolved}
                  aria-label={
                    note.isResolved
                      ? `Reopen note at ${note.timestampRef}`
                      : `Mark note at ${note.timestampRef} as resolved`
                  }
                  onClick={() => void handleToggle(note)}
                  className="inline-flex min-h-9 min-w-9 -m-1.5 shrink-0 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-elevated/70 hover:text-verified disabled:opacity-50"
                >
                  {note.isResolved ? (
                    <CheckCircle2
                      aria-hidden="true"
                      className="h-4 w-4 text-verified"
                    />
                  ) : (
                    <Circle
                      aria-hidden="true"
                      className="h-4 w-4 text-warning"
                    />
                  )}
                </button>
              )}

              <span className="shrink-0 rounded-md bg-band-ink px-1.5 py-0.5 font-mono text-[11px] font-semibold text-band-ink-foreground">
                {note.timestampRef}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className={
                    note.isResolved
                      ? "leading-relaxed text-ink-muted line-through"
                      : "leading-relaxed text-ink"
                  }
                >
                  {note.comment}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  — {note.authorName} · {note.isResolved ? "Resolved" : "Open"}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
