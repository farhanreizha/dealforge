import { DEAL_STATUSES, type DealStatus } from "@/server/db/schema";

export interface DealFunnelPoint {
  status: DealStatus;
  label: string;
  count: number;
  totalValue: number;
}

export interface CampaignBudgetPoint {
  id: string;
  name: string;
  brandName: string;
  spentBudget: number;
  remainingBudget: number;
  overrunAmount: number;
  totalBudget: number;
  utilizationPct: number;
}

const STATUS_LABELS: Record<DealStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  returned: "Returned",
  active: "Active",
  ready_for_finance: "Ready Finance",
  paid: "Paid",
  rejected: "Rejected",
};

export function buildDealFunnelData(
  deals: Array<{ status: DealStatus; agreedAmount: number }>
): DealFunnelPoint[] {
  return DEAL_STATUSES.map((status) => {
    const matched = deals.filter((d) => d.status === status);
    return {
      status,
      label: STATUS_LABELS[status],
      count: matched.length,
      totalValue: matched.reduce((sum, d) => sum + d.agreedAmount, 0),
    };
  });
}

export function buildCampaignBudgetData(
  campaigns: Array<{
    id: string;
    title: string;
    brandName: string;
    totalBudget: number;
    spentBudget: number;
  }>
): CampaignBudgetPoint[] {
  return campaigns.map((cmp) => {
    const remaining = Math.max(0, cmp.totalBudget - cmp.spentBudget);
    const overrunAmount = Math.max(0, cmp.spentBudget - cmp.totalBudget);
    const utilizationPct =
      cmp.totalBudget > 0
        ? Math.round((cmp.spentBudget / cmp.totalBudget) * 100)
        : 0;
    return {
      id: cmp.id,
      name: cmp.title.length > 26 ? `${cmp.title.slice(0, 24)}…` : cmp.title,
      brandName: cmp.brandName,
      spentBudget: cmp.spentBudget,
      remainingBudget: remaining,
      overrunAmount,
      totalBudget: cmp.totalBudget,
      utilizationPct,
    };
  });
}
