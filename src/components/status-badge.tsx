import { cn } from "@/lib/utils";
import type { DealStatus, DeliverableStatus } from "@/server/db/schema";

const DEAL_STATUS_META: Record<
  DealStatus,
  { label: string; className: string }
> = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-700 border-slate-200" },
  submitted: { label: "Submitted", className: "bg-blue-50 text-blue-700 border-blue-200" },
  returned: { label: "Returned", className: "bg-amber-50 text-amber-700 border-amber-200" },
  active: { label: "Active Production", className: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  ready_for_finance: {
    label: "Ready for Finance",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
  paid: { label: "Paid", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Rejected", className: "bg-rose-50 text-rose-700 border-rose-200" },
};

const DELIVERABLE_STATUS_META: Record<
  DeliverableStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending Draft", className: "bg-slate-100 text-slate-700 border-slate-200" },
  in_review: { label: "In Review", className: "bg-blue-50 text-blue-700 border-blue-200" },
  revision_requested: {
    label: "Revision Requested",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  approved: { label: "Approved", className: "bg-teal-50 text-teal-700 border-teal-200" },
  live_verified: {
    label: "Live Verified",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export function DealStatusBadge({ status }: { status: DealStatus }) {
  const meta = DEAL_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

export function DeliverableStatusBadge({ status }: { status: DeliverableStatus }) {
  const meta = DELIVERABLE_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}
