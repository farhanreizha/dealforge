import type {
  DealStatus,
  DeliverableStatus,
  UserRole,
} from "@/server/db/schema";

const DEAL_TRANSITIONS: Record<
  DealStatus,
  Partial<Record<DealStatus, UserRole[]>>
> = {
  draft: {
    submitted: ["creator"],
  },
  submitted: {
    returned: ["campaign_manager", "brand_admin"],
    rejected: ["campaign_manager", "brand_admin"],
    active: ["brand_admin"],
  },
  returned: {
    submitted: ["creator"],
    rejected: ["brand_admin"],
  },
  active: {
    ready_for_finance: ["campaign_manager", "brand_admin"],
    rejected: ["brand_admin"],
  },
  ready_for_finance: {
    paid: ["finance"],
  },
  paid: {},
  rejected: {},
};

const DELIVERABLE_TRANSITIONS: Record<
  DeliverableStatus,
  Partial<Record<DeliverableStatus, UserRole[]>>
> = {
  pending: {
    in_review: ["creator"],
  },
  in_review: {
    revision_requested: ["campaign_manager", "brand_admin"],
    approved: ["campaign_manager", "brand_admin"],
  },
  revision_requested: {
    in_review: ["creator"],
  },
  approved: {
    live_verified: ["campaign_manager", "brand_admin"],
  },
  live_verified: {},
};

export function isDealTransitionDefined(
  from: DealStatus,
  to: DealStatus
): boolean {
  return Boolean(DEAL_TRANSITIONS[from]?.[to]);
}

export function canTransitionDeal(
  from: DealStatus,
  to: DealStatus,
  role: UserRole
): boolean {
  const allowedRoles = DEAL_TRANSITIONS[from]?.[to];
  if (!allowedRoles) return false;
  return allowedRoles.includes(role);
}

export function canTransitionDeliverable(
  from: DeliverableStatus,
  to: DeliverableStatus,
  role: UserRole
): boolean {
  const allowedRoles = DELIVERABLE_TRANSITIONS[from]?.[to];
  if (!allowedRoles) return false;
  return allowedRoles.includes(role);
}

export function getAllowedDealNextStatuses(
  from: DealStatus,
  role: UserRole
): DealStatus[] {
  const transitions = DEAL_TRANSITIONS[from] ?? {};
  return (Object.entries(transitions) as [DealStatus, UserRole[]][])
    .filter(([, roles]) => roles.includes(role))
    .map(([status]) => status);
}

export function calculatePayout(grossAmount: number, taxRate = 0.025) {
  const safeGross = Math.max(0, Math.round(grossAmount));
  const taxAmount = Math.round(safeGross * taxRate);
  const netAmount = safeGross - taxAmount;
  return { grossAmount: safeGross, taxAmount, netAmount };
}
