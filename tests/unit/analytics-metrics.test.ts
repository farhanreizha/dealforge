import { describe, expect, it } from "vitest";
import {
  buildCampaignBudgetData,
  buildDealFunnelData,
} from "@/modules/analytics/metrics";

describe("Analytics Aggregation Helpers", () => {
  it("aggregates deal funnel counts and values across all 7 statuses, including empty input", () => {
    const empty = buildDealFunnelData([]);
    expect(empty).toHaveLength(7);
    expect(empty.every((p) => p.count === 0 && p.totalValue === 0)).toBe(true);

    const funnel = buildDealFunnelData([
      { status: "active", agreedAmount: 18_000_000 },
      { status: "active", agreedAmount: 12_000_000 },
      { status: "paid", agreedAmount: 20_000_000 },
    ]);

    expect(funnel).toHaveLength(7);
    expect(funnel.find((p) => p.status === "active")).toMatchObject({
      count: 2,
      totalValue: 30_000_000,
    });
    expect(funnel.find((p) => p.status === "paid")).toMatchObject({
      count: 1,
      totalValue: 20_000_000,
    });
  });

  it("computes remaining budget, Soft Budget Overrun, zero-budget safety, and title truncation", () => {
    const data = buildCampaignBudgetData([
      {
        id: "cmp_1",
        title: "Q4 Tech Launch",
        brandName: "NovaGear",
        totalBudget: 100_000_000,
        spentBudget: 35_000_000,
      },
      {
        id: "cmp_2",
        title: "An Extremely Long Campaign Title Exceeding 26 Characters",
        brandName: "NovaGear",
        totalBudget: 100_000_000,
        spentBudget: 125_000_000,
      },
      {
        id: "cmp_3",
        title: "Zero Budget Edge",
        brandName: "NovaGear",
        totalBudget: 0,
        spentBudget: 0,
      },
    ]);

    expect(data[0]).toMatchObject({
      name: "Q4 Tech Launch",
      spentBudget: 35_000_000,
      remainingBudget: 65_000_000,
      overrunAmount: 0,
      utilizationPct: 35,
    });
    expect(data[1]).toMatchObject({
      name: "An Extremely Long Campai…",
      spentBudget: 125_000_000,
      remainingBudget: 0,
      overrunAmount: 25_000_000,
      utilizationPct: 125,
    });
    expect(data[2]).toMatchObject({
      remainingBudget: 0,
      overrunAmount: 0,
      utilizationPct: 0,
    });
  });
});
