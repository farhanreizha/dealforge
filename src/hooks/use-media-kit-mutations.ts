"use client";

import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/client-api";

export interface CreatorProfilePayload {
  id: string;
  niche: string;
  bio: string;
  youtubeChannelId: string | null;
  youtubeHandle: string | null;
  subscriberCount: number;
  avgViews: number;
  engagementRate: number;
  rateCardJson: string;
  lastSyncedAt: string | null;
}

export interface SaveMediaKitVariables {
  niche: string;
  bio: string;
  youtubeHandle: string;
  youtubeChannelId: string;
  subscriberCount: number;
  avgViews: number;
  engagementRate: number;
  rateCard: Record<string, number>;
}

export interface SyncYouTubeVariables {
  youtubeHandle?: string;
  youtubeChannelId?: string;
}

export interface SyncYouTubeResponse {
  profile: CreatorProfilePayload;
  source: "youtube_api" | "mock_fallback";
}

export function useSaveMediaKitMutation() {
  return useMutation({
    mutationFn: (payload: SaveMediaKitVariables) =>
      apiRequest<{ profile: CreatorProfilePayload }>("/api/media-kit", {
        method: "PUT",
        body: payload,
      }),
  });
}

export function useSyncYouTubeMutation() {
  return useMutation({
    mutationFn: (payload: SyncYouTubeVariables) =>
      apiRequest<SyncYouTubeResponse>("/api/media-kit/sync-youtube", {
        method: "POST",
        body: payload,
      }),
  });
}
