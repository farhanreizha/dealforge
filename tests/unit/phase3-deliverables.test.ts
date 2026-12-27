import { describe, expect, it } from "vitest";
import {
  createDeliverableSchema,
  httpUrlSchema,
  reviewDeliverableSchema,
  shouldAdvanceDealToFinance,
  submitDeliverableUrlSchema,
  timestampRefSchema,
} from "@/modules/deliverables/schemas";

describe("Deliverable URL & Timestamp Validation", () => {
  it("accepts valid http/https URLs and rejects unsafe protocols", () => {
    expect(httpUrlSchema.safeParse("https://youtube.com/watch?v=abc123").success).toBe(
      true
    );
    expect(httpUrlSchema.safeParse("http://example.com/draft.mp4").success).toBe(
      true
    );
    expect(httpUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(httpUrlSchema.safeParse("data:text/html,<h1>x</h1>").success).toBe(
      false
    );
    expect(httpUrlSchema.safeParse("not-a-url").success).toBe(false);
  });

  it("validates MM:SS and HH:MM:SS timestamp references", () => {
    expect(timestampRefSchema.safeParse("00:00").success).toBe(true);
    expect(timestampRefSchema.safeParse("01:15").success).toBe(true);
    expect(timestampRefSchema.safeParse("1:02:45").success).toBe(true);
    expect(timestampRefSchema.safeParse("1m15s").success).toBe(false);
    expect(timestampRefSchema.safeParse("abc").success).toBe(false);
  });
});

describe("Deliverable Schemas", () => {
  it("validates creating a deliverable", () => {
    const valid = createDeliverableSchema.safeParse({
      type: "youtube_video",
      title: "Dedicated 10-Min Review",
      description: "Include CTA link in description",
      dueDate: "2026-12-31",
    });
    expect(valid.success).toBe(true);

    const invalidDate = createDeliverableSchema.safeParse({
      type: "youtube_video",
      title: "Dedicated 10-Min Review",
      dueDate: "31-12-2026",
    });
    expect(invalidDate.success).toBe(false);
  });

  it("validates draft and live URL submissions", () => {
    expect(
      submitDeliverableUrlSchema.safeParse({
        kind: "draft",
        draftUrl: "https://drive.google.com/file/d/abc/view",
      }).success
    ).toBe(true);

    expect(
      submitDeliverableUrlSchema.safeParse({
        kind: "live",
        liveUrl: "https://youtu.be/demo123",
      }).success
    ).toBe(true);
  });

  it("validates review actions and requires comment for request_revision", () => {
    expect(
      reviewDeliverableSchema.safeParse({
        action: "request_revision",
        timestampRef: "01:15",
        comment: "Add discount code overlay on screen",
      }).success
    ).toBe(true);

    expect(
      reviewDeliverableSchema.safeParse({
        action: "request_revision",
        timestampRef: "01:15",
        comment: "Fix",
      }).success
    ).toBe(false);

    expect(
      reviewDeliverableSchema.safeParse({ action: "approve" }).success
    ).toBe(true);
    expect(
      reviewDeliverableSchema.safeParse({ action: "verify_live" }).success
    ).toBe(true);
  });
});

describe("Auto-Transition to Ready for Finance", () => {
  it("returns true only when every deliverable is live_verified", () => {
    expect(shouldAdvanceDealToFinance([])).toBe(false);
    expect(shouldAdvanceDealToFinance(["live_verified", "approved"])).toBe(false);
    expect(shouldAdvanceDealToFinance(["live_verified", "in_review"])).toBe(false);
    expect(shouldAdvanceDealToFinance(["live_verified"])).toBe(true);
    expect(
      shouldAdvanceDealToFinance(["live_verified", "live_verified"])
    ).toBe(true);
  });
});
