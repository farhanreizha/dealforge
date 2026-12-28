import { describe, expect, it } from "vitest";
import {
  calculatePayout,
  canTransitionDeal,
  canTransitionDeliverable,
  getAllowedDealNextStatuses,
} from "@/modules/deals/state-machine";

describe("DealForge State Machine", () => {
  it("allows valid deal transitions per role", () => {
    expect(canTransitionDeal("draft", "submitted", "creator")).toBe(true);
    expect(canTransitionDeal("submitted", "returned", "campaign_manager")).toBe(true);
    expect(canTransitionDeal("submitted", "active", "brand_admin")).toBe(true);
    expect(canTransitionDeal("active", "ready_for_finance", "campaign_manager")).toBe(true);
    expect(canTransitionDeal("ready_for_finance", "paid", "finance")).toBe(true);
  });

  it("blocks illegal deal transitions and unauthorized roles", () => {
    expect(canTransitionDeal("draft", "paid", "finance")).toBe(false);
    expect(canTransitionDeal("submitted", "active", "creator")).toBe(false);
    expect(canTransitionDeal("ready_for_finance", "paid", "brand_admin")).toBe(false);
    expect(canTransitionDeal("paid", "draft", "brand_admin")).toBe(false);
  });

  it("returns allowed next statuses accurately", () => {
    expect(getAllowedDealNextStatuses("submitted", "brand_admin")).toEqual([
      "returned",
      "rejected",
      "active",
    ]);
    expect(getAllowedDealNextStatuses("submitted", "finance")).toEqual([]);
  });

  it("enforces deliverable review and revision loop", () => {
    expect(canTransitionDeliverable("pending", "in_review", "creator")).toBe(true);
    expect(
      canTransitionDeliverable("in_review", "revision_requested", "campaign_manager")
    ).toBe(true);
    expect(
      canTransitionDeliverable("revision_requested", "in_review", "creator")
    ).toBe(true);
    expect(
      canTransitionDeliverable("approved", "live_verified", "campaign_manager")
    ).toBe(true);
    expect(canTransitionDeliverable("pending", "live_verified", "creator")).toBe(false);
  });
});

describe("Payout Calculation", () => {
  it("calculates gross, PPh 2.5% tax, and net payout accurately", () => {
    expect(calculatePayout(18_000_000)).toEqual({
      grossAmount: 18_000_000,
      taxAmount: 450_000,
      netAmount: 17_550_000,
    });
  });
});
