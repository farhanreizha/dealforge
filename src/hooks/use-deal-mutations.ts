"use client";

import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/client-api";

export interface CreatePitchVariables {
  mode: "draft" | "submitted";
  campaignId: string;
  title: string;
  pitchSummary: string;
  agreedAmount: number;
}

export interface CreatePitchResponse {
  deal: {
    id: string;
    code: string;
    status: string;
  };
}

export interface RevisePitchVariables {
  dealId: string;
  mode: "draft" | "submitted";
  title: string;
  pitchSummary: string;
  agreedAmount: number;
}

export interface ReviewDealVariables {
  dealId: string;
  decision: "returned" | "rejected" | "active";
  agreedAmount?: number;
  returnReason?: string;
}

export interface ReviewDealResponse {
  deal: {
    id: string;
    status: string;
  };
  document?: {
    id: string;
    docNumber: string;
    verifyHash: string;
  } | null;
}

export function useCreatePitchMutation() {
  return useMutation({
    mutationFn: (payload: CreatePitchVariables) =>
      apiRequest<CreatePitchResponse>("/api/deals", {
        method: "POST",
        body: payload,
      }),
  });
}

export function useRevisePitchMutation() {
  return useMutation({
    mutationFn: ({ dealId, ...body }: RevisePitchVariables) =>
      apiRequest<{ deal: { id: string; status: string } }>(
        `/api/deals/${dealId}`,
        {
          method: "PATCH",
          body,
        }
      ),
  });
}

export function useReviewDealMutation() {
  return useMutation({
    mutationFn: ({ dealId, decision, agreedAmount, returnReason }: ReviewDealVariables) =>
      apiRequest<ReviewDealResponse>(`/api/deals/${dealId}/review`, {
        method: "POST",
        body:
          decision === "active"
            ? { decision, agreedAmount }
            : { decision, returnReason },
      }),
  });
}
