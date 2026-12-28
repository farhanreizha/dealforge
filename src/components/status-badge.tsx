import { PAYOUT_STATUS_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type {
  CampaignStatus,
  DealStatus,
  DeliverableStatus,
  PayoutStatus,
} from "@/server/db/schema";

const DEAL_STATUS_META: Record<
  DealStatus,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className: "bg-surface-subtle text-ink-secondary border-border",
  },
  submitted: {
    label: "Submitted",
    className: "bg-accent-soft text-accent border-accent/25",
  },
  returned: {
    label: "Returned",
    className: "bg-warning-soft text-warning border-warning-border",
  },
  active: {
    label: "Active Production",
    className: "bg-accent-soft text-accent border-accent/30",
  },
  ready_for_finance: {
    label: "Ready for Finance",
    className: "bg-verified-soft text-verified border-verified-border",
  },
  paid: {
    label: "Paid",
    className: "bg-verified-soft text-verified border-verified-border",
  },
  rejected: {
    label: "Rejected",
    className: "bg-danger-soft text-danger border-danger-border",
  },
};

const DELIVERABLE_STATUS_META: Record<
  DeliverableStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending Draft",
    className: "bg-surface-subtle text-ink-secondary border-border",
  },
  in_review: {
    label: "In Review",
    className: "bg-accent-soft text-accent border-accent/25",
  },
  revision_requested: {
    label: "Revision Requested",
    className: "bg-warning-soft text-warning border-warning-border",
  },
  approved: {
    label: "Approved",
    className: "bg-verified-soft text-verified border-verified-border",
  },
  live_verified: {
    label: "Live Verified",
    className: "bg-verified-soft text-verified border-verified-border",
  },
};

const CAMPAIGN_STATUS_META: Record<
  CampaignStatus,
  { label: string; className: string }
> = {
  open: {
    label: "Open for Pitches",
    className: "bg-verified-soft text-verified border-verified-border",
  },
  closed: {
    label: "Closed",
    className: "bg-surface-subtle text-ink-muted border-border",
  },
  archived: {
    label: "Archived",
    className: "bg-surface-subtle text-ink-muted border-border",
  },
};

export function DealStatusBadge({ status }: { status: DealStatus }) {
  const meta = DEAL_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

export function DeliverableStatusBadge({
  status,
}: {
  status: DeliverableStatus;
}) {
  const meta = DELIVERABLE_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

const PAYOUT_STATUS_META: Record<
  PayoutStatus,
  { label: string; className: string }
> = {
  pending: {
    label: PAYOUT_STATUS_LABELS.pending,
    className: "bg-warning-soft text-warning border-warning-border",
  },
  invoiced: {
    label: PAYOUT_STATUS_LABELS.invoiced,
    className: "bg-accent-soft text-accent border-accent/25",
  },
  paid: {
    label: PAYOUT_STATUS_LABELS.paid,
    className: "bg-verified-soft text-verified border-verified-border",
  },
};

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const meta = CAMPAIGN_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  const meta = PAYOUT_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}
