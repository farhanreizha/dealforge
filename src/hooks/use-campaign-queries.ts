"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/client-api";
import type { CampaignRecord } from "@/modules/workspace";
import type { CampaignStatus } from "@/server/db/schema";

export const CAMPAIGNS_QUERY_KEY = ["campaigns"] as const;

export interface SaveCampaignVariables {
  campaignId?: string | null;
  brandName: string;
  title: string;
  category: string;
  brief: string;
  totalBudget: number;
  startDate: string;
  endDate: string;
}

export function useCampaignsQuery(initialCampaigns?: CampaignRecord[]) {
  return useQuery({
    queryKey: CAMPAIGNS_QUERY_KEY,
    queryFn: async () => {
      const data = await apiRequest<{ campaigns: CampaignRecord[] }>(
        "/api/campaigns"
      );
      return data.campaigns;
    },
    initialData: initialCampaigns,
  });
}

export function useSaveCampaignMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ campaignId, ...payload }: SaveCampaignVariables) =>
      apiRequest<{ campaign: CampaignRecord }>(
        campaignId ? `/api/campaigns/${campaignId}` : "/api/campaigns",
        {
          method: campaignId ? "PATCH" : "POST",
          body: payload,
        }
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
    },
  });
}

export function useUpdateCampaignStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      campaignId,
      status,
    }: {
      campaignId: string;
      status: CampaignStatus;
    }) =>
      apiRequest<{ campaign: CampaignRecord }>(`/api/campaigns/${campaignId}`, {
        method: "PATCH",
        body: { status },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CAMPAIGNS_QUERY_KEY });
    },
  });
}
