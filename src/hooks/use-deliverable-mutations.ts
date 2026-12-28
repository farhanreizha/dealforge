"use client";

import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/client-api";
import type { DeliverableType } from "@/server/db/schema";

export interface CreateDeliverableVariables {
  dealId: string;
  type: DeliverableType;
  title: string;
  description: string;
  dueDate: string;
}

export interface UpdateDeliverableVariables {
  deliverableId: string;
  type: DeliverableType;
  title: string;
  description: string;
  dueDate: string;
}

export type SubmitDeliverableUrlVariables =
  | {
      deliverableId: string;
      kind: "draft";
      draftUrl: string;
    }
  | {
      deliverableId: string;
      kind: "live";
      liveUrl: string;
    };

export type ReviewDeliverableVariables =
  | {
      deliverableId: string;
      action: "request_revision";
      timestampRef: string;
      comment: string;
    }
  | {
      deliverableId: string;
      action: "approve" | "verify_live";
    };

export interface ReviewDeliverableResponse {
  deliverable: {
    id: string;
    status: string;
  };
  dealAdvancedToFinance?: boolean;
}

export interface AddRevisionNoteVariables {
  deliverableId: string;
  timestampRef: string;
  comment: string;
}

export interface ToggleRevisionNoteVariables {
  noteId: string;
  isResolved: boolean;
}

export function useCreateDeliverableMutation() {
  return useMutation({
    mutationFn: ({ dealId, ...body }: CreateDeliverableVariables) =>
      apiRequest<{ deliverable: { id: string } }>(
        `/api/deals/${dealId}/deliverables`,
        {
          method: "POST",
          body,
        }
      ),
  });
}

export function useUpdateDeliverableMutation() {
  return useMutation({
    mutationFn: ({ deliverableId, ...body }: UpdateDeliverableVariables) =>
      apiRequest<{ deliverable: { id: string } }>(
        `/api/deliverables/${deliverableId}`,
        {
          method: "PATCH",
          body,
        }
      ),
  });
}

export function useSubmitDeliverableUrlMutation() {
  return useMutation({
    mutationFn: (variables: SubmitDeliverableUrlVariables) => {
      const body =
        variables.kind === "draft"
          ? { kind: "draft", draftUrl: variables.draftUrl }
          : { kind: "live", liveUrl: variables.liveUrl };
      return apiRequest<{ deliverable: { id: string; status: string } }>(
        `/api/deliverables/${variables.deliverableId}/submit`,
        {
          method: "POST",
          body,
        }
      );
    },
  });
}

export function useReviewDeliverableMutation() {
  return useMutation({
    mutationFn: (variables: ReviewDeliverableVariables) => {
      const body =
        variables.action === "request_revision"
          ? {
              action: "request_revision",
              timestampRef: variables.timestampRef,
              comment: variables.comment,
            }
          : { action: variables.action };
      return apiRequest<ReviewDeliverableResponse>(
        `/api/deliverables/${variables.deliverableId}/review`,
        {
          method: "POST",
          body,
        }
      );
    },
  });
}

export function useAddRevisionNoteMutation() {
  return useMutation({
    mutationFn: ({ deliverableId, timestampRef, comment }: AddRevisionNoteVariables) =>
      apiRequest<{ note: { id: string } }>(
        `/api/deliverables/${deliverableId}/notes`,
        {
          method: "POST",
          body: { timestampRef, comment },
        }
      ),
  });
}

export function useToggleRevisionNoteMutation() {
  return useMutation({
    mutationFn: ({ noteId, isResolved }: ToggleRevisionNoteVariables) =>
      apiRequest<{ note: { id: string; isResolved: boolean } }>(
        `/api/revision-notes/${noteId}`,
        {
          method: "PATCH",
          body: { isResolved },
        }
      ),
  });
}
