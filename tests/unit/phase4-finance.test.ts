import { describe, expect, it } from "vitest";
import {
  buildCampaignBudgetData,
  buildDealFunnelData,
} from "@/modules/analytics/metrics";
import { confirmPayoutSchema } from "@/modules/finance/schemas";
import { generateVerifiablePdfBuffer } from "@/modules/documents/pdf-generator";

describe("Finance Payout Schema", () => {
  it("accepts valid transfer proof URLs and rejects unsafe schemes", () => {
    expect(
      confirmPayoutSchema.safeParse({
        proofUrl: "https://drive.google.com/file/d/receipt-123/view",
        notes: "BCA Ref #9910",
      }).success
    ).toBe(true);

    expect(
      confirmPayoutSchema.safeParse({
        proofUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);
  });
});

describe("Analytics Aggregation Helpers", () => {
  it("aggregates deal funnel counts and values across all 7 statuses", () => {
    const funnel = buildDealFunnelData([
      { status: "active", agreedAmount: 18_000_000 },
      { status: "active", agreedAmount: 12_000_000 },
      { status: "paid", agreedAmount: 20_000_000 },
    ]);

    expect(funnel).toHaveLength(7);
    const activePoint = funnel.find((p) => p.status === "active");
    expect(activePoint?.count).toBe(2);
    expect(activePoint?.totalValue).toBe(30_000_000);
  });

  it("computes campaign budget remaining, overrun, and unclamped utilization percentage", () => {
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
        title: "Q4 Overrun Campaign",
        brandName: "NovaGear",
        totalBudget: 100_000_000,
        spentBudget: 125_000_000,
      },
    ]);

    expect(data[0]).toMatchObject({
      spentBudget: 35_000_000,
      remainingBudget: 65_000_000,
      overrunAmount: 0,
      utilizationPct: 35,
    });
    expect(data[1]).toMatchObject({
      spentBudget: 125_000_000,
      remainingBudget: 0,
      overrunAmount: 25_000_000,
      utilizationPct: 125,
    });
  });
});

describe("Verifiable PDF Document Engine (QR + Terbilang)", () => {
  it("generates a valid PDF binary buffer for an Invoice with QR code", async () => {
    const buffer = await generateVerifiablePdfBuffer({
      docType: "invoice",
      docNumber: "INV/DF/2026/12/0001",
      verifyHash: "df-inv-a1b2c3d4",
      issuedAt: "2026-12-27T00:00:00.000Z",
      verifyUrl: "http://localhost:3000/verify/df-inv-a1b2c3d4",
      dealCode: "DF-2026-002",
      dealTitle: "Ergonomic Desk Setup Integration",
      dealStatus: "ready_for_finance",
      brandName: "NovaGear",
      campaignTitle: "Q4 Desk Ecosystem",
      creatorName: "Raka Pratama",
      creatorOrganization: "RakaTech Studio",
      agreedAmount: 20_000_000,
      deliverables: [
        {
          title: "Dedicated YouTube Review",
          type: "youtube_video",
          dueDate: "2026-12-20",
          status: "live_verified",
        },
      ],
      payoutStatus: "invoiced",
    });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });
});
