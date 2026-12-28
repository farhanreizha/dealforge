import type { DeliverableStatus, DeliverableType } from "@/server/db/schema";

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
