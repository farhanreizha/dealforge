import { describe, expect, it } from "vitest";
import {
  computeDefaultPitchAmount,
  formatCampaignStatusLabel,
  formatRateCardLabel,
  formatShortDate,
  getDealAttentionMeta,
  mergeRateCardUpdates,
  parseRateCard,
} from "@/modules/creator/workspace";

describe("creator workspace helpers", () => {
  it("parses valid rate card JSON and ignores invalid entries", () => {
    const parsed = parseRateCard(
      JSON.stringify({
        youtube_video: 18_000_000,
        reels: 6_500_000,
        tiktok: 5_000_000,
        invalid: "abc",
        negative: -100,
      })
    );
    expect(parsed).toEqual({
      youtube_video: 18_000_000,
      reels: 6_500_000,
      tiktok: 5_000_000,
    });
    expect(parseRateCard("not-json")).toEqual({});
    expect(parseRateCard(null)).toEqual({});
  });

  it("preserves existing rate card keys (tiktok, story) when updating youtube_video and reels", () => {
    const existing = {
      youtube_video: 18_000_000,
      reels: 6_500_000,
      tiktok: 5_000_000,
      story: 2_500_000,
    };
    const merged = mergeRateCardUpdates(existing, {
      youtube_video: 20_000_000,
      reels: 7_000_000,
    });
    expect(merged).toEqual({
      youtube_video: 20_000_000,
      reels: 7_000_000,
      tiktok: 5_000_000,
      story: 2_500_000,
    });
  });

  it("computes smart default pitch amount from creator rate card capped by campaign budget", () => {
    expect(
      computeDefaultPitchAmount({ youtube_video: 18_000_000 }, 50_000_000)
    ).toBe(18_000_000);
    expect(
      computeDefaultPitchAmount({ youtube_video: 18_000_000 }, 12_000_000)
    ).toBe(12_000_000);
    expect(computeDefaultPitchAmount({}, 50_000_000)).toBe(15_000_000);
  });

  it("ranks revision_requested and returned deals ahead of ready_for_finance and paid", () => {
    const revisionMeta = getDealAttentionMeta({
      status: "active",
      deliverables: [
        { status: "revision_requested" },
        { status: "live_verified" },
      ],
    });
    const returnedMeta = getDealAttentionMeta({
      status: "returned",
      returnReason: "Clarify timeline",
      deliverables: [],
    });
    const financeMeta = getDealAttentionMeta({
      status: "ready_for_finance",
      deliverables: [{ status: "live_verified" }],
      payout: { status: "pending", netAmount: 17_550_000 },
    });
    const paidMeta = getDealAttentionMeta({
      status: "paid",
      deliverables: [{ status: "live_verified" }],
    });

    expect(revisionMeta.needsAction).toBe(true);
    expect(revisionMeta.attentionLabel).toBe("1 revision requested");
    expect(revisionMeta.verifiedCount).toBe(1);
    expect(returnedMeta.needsAction).toBe(true);
    expect(financeMeta.needsAction).toBe(false);
    expect(revisionMeta.priorityRank).toBeLessThan(returnedMeta.priorityRank);
    expect(returnedMeta.priorityRank).toBeLessThan(financeMeta.priorityRank);
    expect(financeMeta.priorityRank).toBeLessThan(paidMeta.priorityRank);
  });

  it("formats rate card labels, campaign status, and dates cleanly", () => {
    expect(formatRateCardLabel("youtube_video")).toBe("YouTube Video");
    expect(formatRateCardLabel("podcast_read")).toBe("Podcast Read");
    expect(formatCampaignStatusLabel("open")).toBe("Open for Pitches");
    expect(formatCampaignStatusLabel("closed")).toBe("Closed");
    expect(formatShortDate("2026-04-01")).toContain("2026");
  });
});
