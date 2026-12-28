import { Badge, type BadgeTone } from "@/components/ui/badge";
import { PAYOUT_STATUS_LABELS } from "@/lib/labels";
import type {
  CampaignStatus,
  DealStatus,
  DeliverableStatus,
  PayoutStatus,
} from "@/server/db/schema";

const DEAL_STATUS_META: Record<DealStatus, { label: string; tone: BadgeTone }> =
  {
    draft: { label: "Draft", tone: "neutral" },
    submitted: { label: "Submitted", tone: "accent" },
    returned: { label: "Returned", tone: "warning" },
    active: { label: "Active Production", tone: "accent" },
    ready_for_finance: { label: "Ready for Finance", tone: "verified" },
    paid: { label: "Paid", tone: "verified" },
    rejected: { label: "Rejected", tone: "danger" },
  };

const DELIVERABLE_STATUS_META: Record<
  DeliverableStatus,
  { label: string; tone: BadgeTone }
> = {
  pending: { label: "Pending Draft", tone: "neutral" },
  in_review: { label: "In Review", tone: "accent" },
  revision_requested: { label: "Revision Requested", tone: "warning" },
  approved: { label: "Approved", tone: "verified" },
  live_verified: { label: "Live Verified", tone: "verified" },
};

const CAMPAIGN_STATUS_META: Record<
  CampaignStatus,
  { label: string; tone: BadgeTone }
> = {
  open: { label: "Open for Pitches", tone: "verified" },
  closed: { label: "Closed", tone: "neutral" },
  archived: { label: "Archived", tone: "neutral" },
};

const PAYOUT_STATUS_META: Record<
  PayoutStatus,
  { label: string; tone: BadgeTone }
> = {
  pending: { label: PAYOUT_STATUS_LABELS.pending, tone: "warning" },
  invoiced: { label: PAYOUT_STATUS_LABELS.invoiced, tone: "accent" },
  paid: { label: PAYOUT_STATUS_LABELS.paid, tone: "verified" },
};

export function DealStatusBadge({ status }: { status: DealStatus }) {
  const meta = DEAL_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function DeliverableStatusBadge({
  status,
}: {
  status: DeliverableStatus;
}) {
  const meta = DELIVERABLE_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const meta = CAMPAIGN_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  const meta = PAYOUT_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
