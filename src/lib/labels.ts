import type { DeliverableType, PayoutStatus } from "@/server/db/schema";
export { ROLE_LABELS } from "@/modules/auth/redirect";

export const DELIVERABLE_TYPE_LABELS: Record<DeliverableType, string> = {
  youtube_video: "YouTube Video",
  reels: "Instagram Reels",
  tiktok: "TikTok Video",
  story: "Instagram Story",
  blog: "Blog / Article",
};

export const DELIVERABLE_TYPE_OPTIONS: readonly DeliverableType[] = [
  "youtube_video",
  "reels",
  "tiktok",
  "story",
  "blog",
];

export const PAYOUT_STATUS_LABELS: Record<PayoutStatus, string> = {
  pending: "Pending",
  invoiced: "Invoiced",
  paid: "Paid",
};
