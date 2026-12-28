"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui";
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
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-semibold text-ink-secondary">
          Timestamped Revision Notes ({notes.length})
        </p>
        {unresolvedCount > 0 && (
          <Badge tone="warning" size="sm" mono>
            {unresolvedCount} open
          </Badge>
        )}
      </div>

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
                  className="-m-1.5 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-elevated/70 hover:text-verified disabled:opacity-50 sm:min-h-9 sm:min-w-9"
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

              <Badge tone="ink" size="sm" mono>
                {note.timestampRef}
              </Badge>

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
