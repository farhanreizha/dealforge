import type { DealStatus, UserRole } from "@/server/db/schema";

export interface DealVisibilityViewer {
  id: string;
  role: UserRole;
}

export interface DealVisibilityTarget {
  status: DealStatus;
  creatorId: string;
}

/**
 * Draft pitches are private to the creator who saved them.
 * No other user (other creators, Campaign Manager, Brand Admin, Finance)
 * may see a deal while it is still in "draft" status.
 */
export function canViewDeal(
  deal: DealVisibilityTarget,
  viewer: DealVisibilityViewer
): boolean {
  if (deal.status === "draft") {
    return viewer.role === "creator" && deal.creatorId === viewer.id;
  }
  return true;
}

export function filterVisibleDeals<T extends DealVisibilityTarget>(
  deals: T[],
  viewer: DealVisibilityViewer
): T[] {
  return deals.filter((deal) => canViewDeal(deal, viewer));
}
