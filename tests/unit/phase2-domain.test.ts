import { describe, expect, it } from "vitest";
import { createCampaignSchema } from "@/modules/campaigns/schemas";
import {
  pitchSubmissionSchema,
  reviewDealSchema,
} from "@/modules/deals/schemas";
import {
  generateDealCode,
  generateDocumentNumber,
  generateVerifyHash,
} from "@/modules/documents/numbering";
import { buildMockYouTubeStats } from "@/server/services/youtube-sync";

describe("Pitching Discriminated Schema", () => {
  it("allows lightweight draft pitches with minimal fields", () => {
    const result = pitchSubmissionSchema.safeParse({
      mode: "draft",
      campaignId: "cmp_1",
      title: "WIP Concept",
      pitchSummary: "",
      agreedAmount: 0,
    });
    expect(result.success).toBe(true);
  });

  it("rejects submitted pitches with short summary or low amount", () => {
    const result = pitchSubmissionSchema.safeParse({
      mode: "submitted",
      campaignId: "cmp_1",
      title: "Short Pitch",
      pitchSummary: "Too short",
      agreedAmount: 50_000,
    });
    expect(result.success).toBe(false);
  });

  it("accepts complete submitted pitches", () => {
    const result = pitchSubmissionSchema.safeParse({
      mode: "submitted",
      campaignId: "cmp_1",
      title: "Dedicated 12-Min Review & Desk Setup Integration",
      pitchSummary:
        "Full hands-on review featuring ergonomic tests, B-roll montage, and pinned affiliate link.",
      agreedAmount: 18_000_000,
    });
    expect(result.success).toBe(true);
  });
});

describe("Deal Review Schema", () => {
  it("requires a meaningful returnReason when returning a pitch", () => {
    const invalid = reviewDealSchema.safeParse({
      decision: "returned",
      returnReason: "Too high",
    });
    expect(invalid.success).toBe(false);

    const valid = reviewDealSchema.safeParse({
      decision: "returned",
      returnReason: "Please adjust the proposed rate to Rp15,000,000.",
    });
    expect(valid.success).toBe(true);
  });

  it("accepts active lock decision with optional negotiated amount", () => {
    const result = reviewDealSchema.safeParse({
      decision: "active",
      agreedAmount: 16_500_000,
    });
    expect(result.success).toBe(true);
  });
});

describe("Campaign Schema", () => {
  it("rejects campaigns where endDate precedes startDate", () => {
    const result = createCampaignSchema.safeParse({
      brandName: "NovaGear",
      title: "Q4 Mechanical Keyboard Launch",
      category: "Tech",
      brief: "Looking for desk-setup creators to showcase our flagship 75% keyboard.",
      totalBudget: 60_000_000,
      startDate: "2026-10-20",
      endDate: "2026-10-01",
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid campaign payloads", () => {
    const result = createCampaignSchema.safeParse({
      brandName: "NovaGear",
      title: "Q4 Mechanical Keyboard Launch",
      category: "Tech",
      brief: "Looking for desk-setup creators to showcase our flagship 75% keyboard.",
      totalBudget: 60_000_000,
      startDate: "2026-10-01",
      endDate: "2026-11-30",
    });
    expect(result.success).toBe(true);
  });
});

describe("Auto-Document Numbering & Verify Hash", () => {
  it("formats MoU and Invoice document numbers consistently", () => {
    const fixedDate = new Date("2026-08-15T00:00:00.000Z");
    expect(generateDocumentNumber("mou", 3, fixedDate)).toBe("MOU/DF/2026/08/0003");
    expect(generateDocumentNumber("invoice", 12, fixedDate)).toBe("INV/DF/2026/08/0012");
  });

  it("formats sequential deal codes", () => {
    const fixedDate = new Date("2026-08-15T00:00:00.000Z");
    expect(generateDealCode(4, fixedDate)).toBe("DF-2026-004");
  });

  it("generates prefixed hex verify hashes", () => {
    const mouHash = generateVerifyHash("mou");
    const invHash = generateVerifyHash("invoice");
    expect(mouHash).toMatch(/^df-mou-[0-9a-f]{8}$/);
    expect(invHash).toMatch(/^df-inv-[0-9a-f]{8}$/);
    expect(mouHash).not.toBe(invHash);
  });
});

describe("YouTube Sync Mock Fallback", () => {
  it("returns deterministic stats for the same handle", () => {
    const fixedDate = new Date("2026-12-27T00:00:00.000Z");
    const first = buildMockYouTubeStats("@rakatechstudio", fixedDate);
    const second = buildMockYouTubeStats("@rakatechstudio", fixedDate);
    expect(first).toEqual(second);
    expect(first.source).toBe("mock_fallback");
    expect(first.subscriberCount).toBeGreaterThan(0);
    expect(first.avgViews).toBeGreaterThan(0);
  });
});
