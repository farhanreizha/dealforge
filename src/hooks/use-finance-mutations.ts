"use client";

import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/client-api";

export interface IssueInvoiceResponse {
  document: {
    id: string;
    docNumber: string;
    verifyHash: string;
  };
  payout: {
    id: string;
    status: string;
  };
}

export interface ConfirmPayoutVariables {
  dealId: string;
  proofUrl: string;
  notes?: string;
}

export function useIssueInvoiceMutation() {
  return useMutation({
    mutationFn: (dealId: string) =>
      apiRequest<IssueInvoiceResponse>(`/api/payouts/${dealId}/issue-invoice`, {
        method: "POST",
      }),
  });
}

export function useConfirmPayoutMutation() {
  return useMutation({
    mutationFn: ({ dealId, proofUrl, notes }: ConfirmPayoutVariables) =>
      apiRequest<{ deal: { id: string; status: string } }>(
        `/api/payouts/${dealId}/pay`,
        {
          method: "POST",
          body: {
            proofUrl,
            notes: notes?.trim() || undefined,
          },
        }
      ),
  });
}
