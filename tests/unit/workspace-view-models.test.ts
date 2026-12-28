import { describe, expect, it } from "vitest";
import {
  buildBrandWorkspace,
  buildCreatorWorkspace,
  buildFinanceWorkspace,
  buildManagerWorkspace,
  resolveDealPayoutSummary,
} from "@/modules/workspace/view-models";
import type {
  CampaignRecord,
  CreatorProfileRecord,
  DeliverableRecord,
  DocumentRecord,
  PayoutRecord,
  WorkspaceDeal,
} from "@/modules/workspace/workspace-queries";

function makeCampaign(overrides: Partial<CampaignRecord> = {}): CampaignRecord {
  return {
    id: "cmp_1",
    brandAdminId: "user_brand",
    brandName: "KopiKinetik",
    title: "Cold Brew Launch",
    category: "Food & Beverage",
    brief: "Launch campaign brief",
    totalBudget: 50_000_000,
    spentBudget: 24_500_000,
    startDate: "2026-01-01",
    endDate: "2026-03-31",
    status: "open",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeDeliverable(
  overrides: Partial<DeliverableRecord> = {}
): DeliverableRecord {
  return {
    id: "del_1",
    dealId: "deal_1",
    title: "Main Video",
    type: "youtube_video",
    description: "Dedicated integration video",
    dueDate: "2026-02-01",
    status: "pending",
    draftUrl: null,
    liveUrl: null,
    updatedAt: "2026-01-05T00:00:00.000Z",
    ...overrides,
  };
}

function makePayout(overrides: Partial<PayoutRecord> = {}): PayoutRecord {
  return {
    id: "pay_1",
    dealId: "deal_1",
    financeId: "user_finance",
    grossAmount: 18_000_000,
    taxAmount: 450_000,
    netAmount: 17_550_000,
    status: "pending",
    proofUrl: null,
    paidAt: null,
    createdAt: "2026-01-10T00:00:00.000Z",
    ...overrides,
  };
}

function makeDocument(overrides: Partial<DocumentRecord> = {}): DocumentRecord {
  return {
    id: "doc_1",
    dealId: "deal_1",
    docType: "mou",
    docNumber: "MOU/DF/2026/01/0001",
    verifyHash: "df-mou-1",
    metadataJson: "{}",
    issuedAt: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

function makeDeal(overrides: Partial<WorkspaceDeal> = {}): WorkspaceDeal {
  return {
    id: "deal_1",
    code: "DF-2026-001",
    campaignId: "cmp_1",
    creatorId: "user_creator",
    title: "Deep Work Integration",
    pitchSummary: "Dedicated YouTube video integration.",
    mediaKitSnapshotJson: "{}",
    agreedAmount: 20_000_000,
    status: "active",
    returnReason: null,
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    campaign: makeCampaign(),
    creator: {
      id: "user_creator",
      name: "Raka Pratama",
      organization: "Raka Tech Studio",
    },
    deliverables: [],
    payout: null,
    documents: [],
    ...overrides,
  };
}

describe("resolveDealPayoutSummary", () => {
  it("prefers persisted payout figures over recalculated estimates", () => {
    const summary = resolveDealPayoutSummary({
      agreedAmount: 20_000_000,
      payout: {
        grossAmount: 20_000_000,
        taxAmount: 600_000,
        netAmount: 19_400_000,
        status: "invoiced",
      },
    });

    expect(summary).toEqual({
      grossAmount: 20_000_000,
      taxAmount: 600_000,
      netAmount: 19_400_000,
      status: "invoiced",
      isPersisted: true,
    });
  });

  it("falls back to calculated PPh 2.5% projection when no payout exists", () => {
    const summary = resolveDealPayoutSummary({
      agreedAmount: 18_000_000,
      payout: null,
    });

    expect(summary).toEqual({
      grossAmount: 18_000_000,
      taxAmount: 450_000,
      netAmount: 17_550_000,
      status: null,
      isPersisted: false,
    });
  });
});

describe("buildFinanceWorkspace", () => {
  it("prefers persisted payout rows, totals pending vs paid net, and picks ready_for_finance activeDealHref", () => {
    const deals = [
      makeDeal({ id: "deal_active", status: "active", agreedAmount: 10_000_000 }),
      makeDeal({
        id: "deal_paid",
        status: "paid",
        agreedAmount: 10_000_000,
        payout: makePayout({
          id: "pay_1",
          dealId: "deal_paid",
          grossAmount: 10_000_000,
          taxAmount: 300_000,
          netAmount: 9_700_000,
          status: "paid",
          proofUrl: "https://example.com/receipt.pdf",
          paidAt: "2026-02-01T00:00:00.000Z",
        }),
      }),
      makeDeal({
        id: "deal_ready",
        status: "ready_for_finance",
        agreedAmount: 18_000_000,
        payout: makePayout({
          id: "pay_2",
          dealId: "deal_ready",
          grossAmount: 18_000_000,
          taxAmount: 500_000,
          netAmount: 17_500_000,
          status: "invoiced",
        }),
      }),
    ];

    const vm = buildFinanceWorkspace(deals, [makeCampaign()]);

    expect(vm.financeDeals).toHaveLength(2);
    expect(vm.pendingSettlementNet).toBe(17_500_000);
    expect(vm.settledNet).toBe(9_700_000);
    expect(vm.readyCount).toBe(1);
    expect(vm.paidCount).toBe(1);
    expect(vm.activeDealHref).toBe("/deals/deal_ready");
  });

  it("returns null activeDealHref when no visible deals exist", () => {
    const vm = buildFinanceWorkspace([], []);
    expect(vm.activeDealHref).toBeNull();
    expect(vm.financeDeals).toEqual([]);
  });
});

describe("buildManagerWorkspace", () => {
  it("prioritizes in_review deliverables before revision_requested and by dueDate", () => {
    const deals = [
      makeDeal({
        id: "deal_sub",
        code: "DF-2026-002",
        status: "submitted",
      }),
      makeDeal({
        id: "deal_rev",
        code: "DF-2026-001",
        status: "active",
        deliverables: [
          makeDeliverable({
            id: "del_rev",
            dealId: "deal_rev",
            title: "Reels Draft",
            type: "reels",
            dueDate: "2026-02-01",
            status: "revision_requested",
            draftUrl: "https://example.com/d1",
          }),
          makeDeliverable({
            id: "del_review_late",
            dealId: "deal_rev",
            title: "YouTube Late",
            type: "youtube_video",
            dueDate: "2026-02-15",
            status: "in_review",
            draftUrl: "https://example.com/d2",
          }),
          makeDeliverable({
            id: "del_review_early",
            dealId: "deal_rev",
            title: "YouTube Early",
            type: "youtube_video",
            dueDate: "2026-02-05",
            status: "in_review",
            draftUrl: "https://example.com/d3",
          }),
        ],
      }),
    ];

    const vm = buildManagerWorkspace(deals);

    expect(vm.submittedCount).toBe(1);
    expect(vm.activeCount).toBe(1);
    expect(vm.revisionDeliverables.map((d) => d.id)).toEqual([
      "del_review_early",
      "del_review_late",
      "del_rev",
    ]);
    expect(vm.activeDealHref).toBe("/deals/deal_rev");
  });
});

describe("buildBrandWorkspace", () => {
  it("surfaces submitted deals first for activeDealHref, extracts MoU, and counts overrun campaigns", () => {
    const campaigns = [
      makeCampaign({ id: "cmp_ok", totalBudget: 50_000_000, spentBudget: 25_000_000 }),
      makeCampaign({ id: "cmp_over", totalBudget: 20_000_000, spentBudget: 25_000_000 }),
    ];
    const deals = [
      makeDeal({
        id: "deal_active",
        status: "active",
        documents: [
          makeDocument({
            id: "doc_1",
            dealId: "deal_active",
            docType: "mou",
            docNumber: "MOU/DF/2026/01/0001",
            verifyHash: "df-mou-1",
          }),
        ],
      }),
      makeDeal({ id: "deal_submitted", status: "submitted" }),
    ];

    const vm = buildBrandWorkspace(deals, campaigns);

    expect(vm.activeDealHref).toBe("/deals/deal_submitted");
    expect(vm.submittedCount).toBe(1);
    expect(vm.activeCount).toBe(1);
    expect(vm.overrunCampaignCount).toBe(1);
    expect(vm.deals[0]?.mou?.docNumber).toBe("MOU/DF/2026/01/0001");
    expect(vm.deals[1]?.mou).toBeNull();
  });
});

describe("buildCreatorWorkspace", () => {
  it("sorts deal cards once by attention priority and parses rate card + media kit summary", () => {
    const profile: CreatorProfileRecord = {
      id: "cp_1",
      userId: "user_creator",
      youtubeChannelId: "UC123",
      youtubeHandle: "@rakatech",
      niche: "Tech",
      subscriberCount: 180_000,
      avgViews: 40_000,
      engagementRate: 6.2,
      rateCardJson: JSON.stringify({ youtube_video: 20_000_000, tiktok: 8_000_000 }),
      bio: "Tech creator",
      lastSyncedAt: "2026-01-01T00:00:00.000Z",
    };

    const deals = [
      makeDeal({ id: "deal_paid", status: "paid" }),
      makeDeal({
        id: "deal_needs_revision",
        status: "active",
        deliverables: [
          makeDeliverable({
            id: "del_1",
            dealId: "deal_needs_revision",
            title: "Main Video",
            type: "youtube_video",
            dueDate: "2026-02-01",
            status: "revision_requested",
            draftUrl: "https://example.com/draft",
          }),
        ],
      }),
      makeDeal({ id: "deal_returned", status: "returned", returnReason: "Adjust fee" }),
    ];

    const vm = buildCreatorWorkspace(deals, profile);

    expect(vm.dealCards.map((d) => d.id)).toEqual([
      "deal_needs_revision",
      "deal_returned",
      "deal_paid",
    ]);
    expect(vm.activeDealHref).toBe("/deals/deal_needs_revision");
    expect(vm.rateCard).toEqual({ youtube_video: 20_000_000, tiktok: 8_000_000 });
    expect(vm.mediaKitSummary).toEqual({
      youtubeHandle: "@rakatech",
      subscriberCount: 180_000,
      avgViews: 40_000,
      engagementRate: 6.2,
    });
  });
});
