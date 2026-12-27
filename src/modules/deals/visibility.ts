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
 * Deal visibility rules:
 * - A creator may only view deals they own (any status).
 * - Draft pitches are private to the creator who saved them; Campaign Manager,
 *   Brand Admin, and Finance never see a deal while it is in "draft" status.
 * - Non-draft deals are visible to Campaign Manager, Brand Admin, and Finance.
 */
export function canViewDeal(
  deal: DealVisibilityTarget,
  viewer: DealVisibilityViewer
): boolean {
  if (viewer.role === "creator") {
    return deal.creatorId === viewer.id;
  }
  return deal.status !== "draft";
}

export function filterVisibleDeals<T extends DealVisibilityTarget>(
  deals: T[],
  viewer: DealVisibilityViewer
): T[] {
  return deals.filter((deal) => canViewDeal(deal, viewer));
}
