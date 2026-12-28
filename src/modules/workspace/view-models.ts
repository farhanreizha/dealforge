import {
  buildCampaignBudgetData,
  buildDealFunnelData,
  type CampaignBudgetPoint,
  type DealFunnelPoint,
} from "@/modules/analytics/metrics";
import {
  getDealAttentionMeta,
  parseRateCard,
} from "@/modules/creator/workspace";
import { calculatePayout } from "@/modules/finance/payout";
import type {
  CampaignRecord,
  CreatorProfileRecord,
  PayoutRecord,
  WorkspaceDeal,
} from "@/modules/workspace/workspace-queries";
import type {
  DealStatus,
  DeliverableStatus,
  DeliverableType,
  DocumentType,
  PayoutStatus,
} from "@/server/db/schema";

export interface DealPayoutSummary {
  grossAmount: number;
  taxAmount: number;
  netAmount: number;
  status: PayoutStatus | null;
  isPersisted: boolean;
}

/**
 * Resolves financial breakdown for a deal, preferring the persisted payout record
 * when present and falling back to calculated PPh 2.5% projections otherwise.
 */
export function resolveDealPayoutSummary(deal: {
  agreedAmount: number;
  payout: Pick<
    PayoutRecord,
    "grossAmount" | "taxAmount" | "netAmount" | "status"
  > | null;
}): DealPayoutSummary {
  if (deal.payout) {
    return {
      grossAmount: deal.payout.grossAmount,
      taxAmount: deal.payout.taxAmount,
      netAmount: deal.payout.netAmount,
      status: deal.payout.status,
      isPersisted: true,
    };
  }

  const calculated = calculatePayout(deal.agreedAmount);
  return {
    grossAmount: calculated.grossAmount,
    taxAmount: calculated.taxAmount,
    netAmount: calculated.netAmount,
    status: null,
    isPersisted: false,
  };
}

export interface FinanceDealItem {
  id: string;
  code: string;
  title: string;
  status: DealStatus;
  agreedAmount: number;
  creatorName: string;
  creatorOrganization: string;
  brandName: string;
  grossAmount: number;
  taxAmount: number;
  netAmount: number;
  payout: {
    status: PayoutStatus;
    proofUrl: string | null;
    paidAt: string | null;
  } | null;
  documents: Array<{
    id: string;
    docType: DocumentType;
    docNumber: string;
    verifyHash: string;
  }>;
}

export interface FinanceWorkspaceViewModel {
  financeDeals: FinanceDealItem[];
  pendingSettlementNet: number;
  settledNet: number;
  readyCount: number;
  paidCount: number;
  funnelData: DealFunnelPoint[];
  budgetData: CampaignBudgetPoint[];
  activeDealHref: string | null;
}

export function buildFinanceWorkspace(
  deals: WorkspaceDeal[],
  campaigns: CampaignRecord[]
): FinanceWorkspaceViewModel {
  const financeDeals: FinanceDealItem[] = deals
    .filter((d) => d.status === "ready_for_finance" || d.status === "paid")
    .map((d) => {
      const summary = resolveDealPayoutSummary(d);
      return {
        id: d.id,
        code: d.code,
        title: d.title,
        status: d.status,
        agreedAmount: d.agreedAmount,
        creatorName: d.creator?.name ?? "Creator",
        creatorOrganization: d.creator?.organization ?? "Independent",
        brandName: d.campaign?.brandName ?? "Brand",
        grossAmount: summary.grossAmount,
        taxAmount: summary.taxAmount,
        netAmount: summary.netAmount,
        payout: d.payout
          ? {
              status: d.payout.status,
              proofUrl: d.payout.proofUrl,
              paidAt: d.payout.paidAt,
            }
          : null,
        documents: d.documents.map((doc) => ({
          id: doc.id,
          docType: doc.docType,
          docNumber: doc.docNumber,
          verifyHash: doc.verifyHash,
        })),
      };
    });

  let pendingSettlementNet = 0;
  let settledNet = 0;
  let readyCount = 0;
  let paidCount = 0;

  for (const deal of financeDeals) {
    if (deal.status === "ready_for_finance") {
      pendingSettlementNet += deal.netAmount;
      readyCount += 1;
    } else if (deal.status === "paid") {
      settledNet += deal.netAmount;
      paidCount += 1;
    }
  }

  const prioritizedDeal =
    financeDeals.find((d) => d.status === "ready_for_finance") ??
    financeDeals.find((d) => d.status === "paid") ??
    deals[0] ??
    null;

  return {
    financeDeals,
    pendingSettlementNet,
    settledNet,
    readyCount,
    paidCount,
    funnelData: buildDealFunnelData(deals),
    budgetData: buildCampaignBudgetData(campaigns),
    activeDealHref: prioritizedDeal ? `/deals/${prioritizedDeal.id}` : null,
  };
}

export interface ManagerRevisionDeliverable {
  id: string;
  title: string;
  type: DeliverableType;
  status: DeliverableStatus;
  dueDate: string;
  dealId: string;
  dealCode: string;
  dealTitle: string;
  creatorName: string;
}

export interface ManagerWorkspaceViewModel {
  deals: WorkspaceDeal[];
  submittedCount: number;
  activeCount: number;
  revisionDeliverables: ManagerRevisionDeliverable[];
  activeDealHref: string | null;
}

export function buildManagerWorkspace(
  deals: WorkspaceDeal[]
): ManagerWorkspaceViewModel {
  const submittedCount = deals.filter((d) => d.status === "submitted").length;
  const activeCount = deals.filter((d) => d.status === "active").length;

  const revisionDeliverables: ManagerRevisionDeliverable[] = deals
    .flatMap((d) =>
      d.deliverables
        .filter(
          (del) =>
            del.status === "in_review" || del.status === "revision_requested"
        )
        .map((del) => ({
          id: del.id,
          title: del.title,
          type: del.type,
          status: del.status,
          dueDate: del.dueDate,
          dealId: d.id,
          dealCode: d.code,
          dealTitle: d.title,
          creatorName: d.creator?.name ?? "Creator",
        }))
    )
    .sort((a, b) => {
      const aRank = a.status === "in_review" ? 0 : 1;
      const bRank = b.status === "in_review" ? 0 : 1;
      if (aRank !== bRank) return aRank - bRank;
      return a.dueDate.localeCompare(b.dueDate);
    });

  const prioritizedDeal =
    deals.find((d) => d.deliverables.some((del) => del.status === "in_review")) ??
    deals.find((d) => d.status === "submitted") ??
    deals.find((d) => d.status === "active") ??
    deals[0] ??
    null;

  return {
    deals,
    submittedCount,
    activeCount,
    revisionDeliverables,
    activeDealHref: prioritizedDeal ? `/deals/${prioritizedDeal.id}` : null,
  };
}

export interface BrandDealSummaryItem {
  id: string;
  code: string;
  title: string;
  status: DealStatus;
  agreedAmount: number;
  creatorName: string;
  campaignBrandName: string;
  mou: {
    id: string;
    docNumber: string;
    verifyHash: string;
  } | null;
}

export interface BrandWorkspaceViewModel {
  deals: BrandDealSummaryItem[];
  submittedCount: number;
  activeCount: number;
  overrunCampaignCount: number;
  activeDealHref: string | null;
}

export function buildBrandWorkspace(
  deals: WorkspaceDeal[],
  campaigns: CampaignRecord[]
): BrandWorkspaceViewModel {
  const dealItems: BrandDealSummaryItem[] = deals.map((deal) => {
    const mou = deal.documents.find((doc) => doc.docType === "mou") ?? null;
    return {
      id: deal.id,
      code: deal.code,
      title: deal.title,
      status: deal.status,
      agreedAmount: deal.agreedAmount,
      creatorName: deal.creator?.name ?? "Creator",
      campaignBrandName: deal.campaign?.brandName ?? "Brand",
      mou: mou
        ? {
            id: mou.id,
            docNumber: mou.docNumber,
            verifyHash: mou.verifyHash,
          }
        : null,
    };
  });

  const budgetPoints = buildCampaignBudgetData(campaigns);
  const overrunCampaignCount = budgetPoints.filter(
    (point) => point.overrunAmount > 0
  ).length;

  const prioritizedDeal =
    deals.find((d) => d.status === "submitted") ??
    deals.find((d) => d.status === "active") ??
    deals[0] ??
    null;

  return {
    deals: dealItems,
    submittedCount: deals.filter((d) => d.status === "submitted").length,
    activeCount: deals.filter((d) => d.status === "active").length,
    overrunCampaignCount,
    activeDealHref: prioritizedDeal ? `/deals/${prioritizedDeal.id}` : null,
  };
}

export interface CreatorDealCardItem {
  id: string;
  code: string;
  title: string;
  status: DealStatus;
  pitchSummary: string;
  returnReason: string | null;
  agreedAmount: number;
  campaignBrandName: string | null;
  campaignTitle: string | null;
  deliverables: Array<{ id: string; status: DeliverableStatus }>;
  hasMoU: boolean;
  payout: { status: PayoutStatus; netAmount: number } | null;
}

export interface CreatorWorkspaceViewModel {
  dealCards: CreatorDealCardItem[];
  activeDealHref: string | null;
  rateCard: Record<string, number>;
  mediaKitSummary: {
    youtubeHandle: string | null;
    subscriberCount: number;
    avgViews: number;
    engagementRate: number;
  } | null;
}

export function buildCreatorWorkspace(
  deals: WorkspaceDeal[],
  profile: CreatorProfileRecord | null
): CreatorWorkspaceViewModel {
  const dealCards: CreatorDealCardItem[] = deals
    .map((deal) => ({
      id: deal.id,
      code: deal.code,
      title: deal.title,
      status: deal.status,
      pitchSummary: deal.pitchSummary,
      returnReason: deal.returnReason ?? null,
      agreedAmount: deal.agreedAmount,
      campaignBrandName: deal.campaign?.brandName ?? null,
      campaignTitle: deal.campaign?.title ?? null,
      deliverables: deal.deliverables.map((del) => ({
        id: del.id,
        status: del.status,
      })),
      hasMoU: deal.documents.some((doc) => doc.docType === "mou"),
      payout: deal.payout
        ? {
            status: deal.payout.status,
            netAmount: deal.payout.netAmount,
          }
        : null,
    }))
    .sort(
      (a, b) =>
        getDealAttentionMeta(a).priorityRank -
        getDealAttentionMeta(b).priorityRank
    );

  const prioritizedDeal = dealCards[0] ?? null;

  return {
    dealCards,
    activeDealHref: prioritizedDeal ? `/deals/${prioritizedDeal.id}` : null,
    rateCard: parseRateCard(profile?.rateCardJson),
    mediaKitSummary: profile
      ? {
          youtubeHandle: profile.youtubeHandle,
          subscriberCount: profile.subscriberCount,
          avgViews: profile.avgViews,
          engagementRate: profile.engagementRate,
        }
      : null,
  };
}
