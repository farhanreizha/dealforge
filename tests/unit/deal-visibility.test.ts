import { describe, expect, it } from "vitest";
import { canViewDeal, filterVisibleDeals } from "@/modules/deals/visibility";

const owner = { id: "user_creator", role: "creator" as const };
const otherCreator = { id: "user_creator_2", role: "creator" as const };
const manager = { id: "user_manager", role: "campaign_manager" as const };
const brand = { id: "user_brand", role: "brand_admin" as const };
const finance = { id: "user_finance", role: "finance" as const };

describe("Deal Visibility (draft privacy & creator ownership)", () => {
  const draftDeal = { id: "d1", status: "draft" as const, creatorId: owner.id };
  const submittedDeal = {
    id: "d2",
    status: "submitted" as const,
    creatorId: owner.id,
  };

  it("lets only the owning creator view a draft deal", () => {
    expect(canViewDeal(draftDeal, owner)).toBe(true);
    expect(canViewDeal(draftDeal, otherCreator)).toBe(false);
    expect(canViewDeal(draftDeal, manager)).toBe(false);
    expect(canViewDeal(draftDeal, brand)).toBe(false);
    expect(canViewDeal(draftDeal, finance)).toBe(false);
  });

  it("lets internal roles view non-draft deals", () => {
    expect(canViewDeal(submittedDeal, manager)).toBe(true);
    expect(canViewDeal(submittedDeal, brand)).toBe(true);
    expect(canViewDeal(submittedDeal, finance)).toBe(true);
  });

  it("restricts creators to their own deals in any status", () => {
    const activeDeal = { id: "d3", status: "active" as const, creatorId: owner.id };
    expect(canViewDeal(submittedDeal, owner)).toBe(true);
    expect(canViewDeal(activeDeal, owner)).toBe(true);
    expect(canViewDeal(submittedDeal, otherCreator)).toBe(false);
    expect(canViewDeal(activeDeal, otherCreator)).toBe(false);
    expect(filterVisibleDeals([draftDeal, submittedDeal, activeDeal], otherCreator)).toEqual([]);
  });

  it("filters draft deals out of other roles' lists", () => {
    const list = [draftDeal, submittedDeal];
    expect(filterVisibleDeals(list, owner).map((d) => d.id)).toEqual([
      "d1",
      "d2",
    ]);
    expect(filterVisibleDeals(list, manager).map((d) => d.id)).toEqual(["d2"]);
  });
});
