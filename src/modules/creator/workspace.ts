import type {
  CampaignStatus,
  DealStatus,
  DeliverableStatus,
  PayoutStatus,
} from "@/server/db/schema";

const KNOWN_RATE_LABELS: Record<string, string> = {
  youtube_video: "YouTube Video",
  reels: "Reels / Short",
  tiktok: "TikTok Video",
  story: "Instagram Story",
};

export const DEFAULT_RATE_CARD_KEYS = ["youtube_video", "reels"] as const;

export function parseRateCard(json: string | null | undefined): Record<string, number> {
  if (!json) return {};
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        result[k] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function mergeRateCardUpdates(
  existing: Record<string, number>,
  updates: Record<string, number>
): Record<string, number> {
  const merged: Record<string, number> = { ...existing };
  for (const [key, value] of Object.entries(updates)) {
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
      merged[key] = Math.round(value);
    }
  }
  return merged;
}

export function formatRateCardLabel(key: string): string {
  if (KNOWN_RATE_LABELS[key]) {
    return KNOWN_RATE_LABELS[key];
  }
  return key
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function computeDefaultPitchAmount(
  rateCard: Record<string, number>,
  campaignBudget: number
): number {
  const preferred =
    (rateCard.youtube_video && rateCard.youtube_video > 0
      ? rateCard.youtube_video
      : Object.values(rateCard).find((v) => v > 0)) ?? 15_000_000;

  if (campaignBudget > 0) {
    return Math.min(preferred, campaignBudget);
  }
  return preferred;
}

export interface DealAttentionInput {
  status: DealStatus;
  returnReason?: string | null;
  deliverables: Array<{ status: DeliverableStatus }>;
  payout?: { status: PayoutStatus; netAmount: number } | null;
}

export interface DealAttentionMeta {
  needsAction: boolean;
  priorityRank: number;
  revisionCount: number;
  pendingDraftCount: number;
  awaitingLiveCount: number;
  verifiedCount: number;
  totalDeliverables: number;
  attentionLabel: string | null;
  attentionTone: "warning" | "accent" | "verified" | "neutral";
}

export function getDealAttentionMeta(deal: DealAttentionInput): DealAttentionMeta {
  const totalDeliverables = deal.deliverables.length;
  const revisionCount = deal.deliverables.filter(
    (d) => d.status === "revision_requested"
  ).length;
  const pendingDraftCount = deal.deliverables.filter(
    (d) => d.status === "pending"
  ).length;
  const awaitingLiveCount = deal.deliverables.filter(
    (d) => d.status === "approved"
  ).length;
  const verifiedCount = deal.deliverables.filter(
    (d) => d.status === "live_verified"
  ).length;

  if (revisionCount > 0) {
    return {
      needsAction: true,
      priorityRank: 0,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel:
        revisionCount === 1
          ? "1 revision requested"
          : `${revisionCount} revisions requested`,
      attentionTone: "warning",
    };
  }

  if (deal.status === "returned") {
    return {
      needsAction: true,
      priorityRank: 1,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel: "Pitch returned for updates",
      attentionTone: "warning",
    };
  }

  if (deal.status === "active" && awaitingLiveCount > 0) {
    return {
      needsAction: true,
      priorityRank: 2,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel:
        awaitingLiveCount === 1
          ? "1 approved draft awaiting live link"
          : `${awaitingLiveCount} drafts awaiting live links`,
      attentionTone: "accent",
    };
  }

  if (deal.status === "active" && pendingDraftCount > 0) {
    return {
      needsAction: true,
      priorityRank: 3,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel:
        pendingDraftCount === 1
          ? "1 deliverable awaiting draft"
          : `${pendingDraftCount} deliverables awaiting drafts`,
      attentionTone: "accent",
    };
  }

  if (deal.status === "draft") {
    return {
      needsAction: true,
      priorityRank: 4,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel: "Private draft — ready to submit",
      attentionTone: "neutral",
    };
  }

  if (deal.status === "ready_for_finance") {
    return {
      needsAction: false,
      priorityRank: 5,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel: "Cleared for finance payout",
      attentionTone: "verified",
    };
  }

  if (deal.status === "active") {
    return {
      needsAction: false,
      priorityRank: 6,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel: null,
      attentionTone: "neutral",
    };
  }

  if (deal.status === "submitted") {
    return {
      needsAction: false,
      priorityRank: 7,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel: "Awaiting brand review",
      attentionTone: "neutral",
    };
  }

  if (deal.status === "paid") {
    return {
      needsAction: false,
      priorityRank: 8,
      revisionCount,
      pendingDraftCount,
      awaitingLiveCount,
      verifiedCount,
      totalDeliverables,
      attentionLabel: "Payout completed",
      attentionTone: "verified",
    };
  }

  return {
    needsAction: false,
    priorityRank: 9,
    revisionCount,
    pendingDraftCount,
    awaitingLiveCount,
    verifiedCount,
    totalDeliverables,
    attentionLabel: null,
    attentionTone: "neutral",
  };
}

export function formatCampaignStatusLabel(status: CampaignStatus): string {
  if (status === "open") return "Open for Pitches";
  if (status === "archived") return "Archived";
  return "Closed";
}

export function formatShortDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(parsed);
}
