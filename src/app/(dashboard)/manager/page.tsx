import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  buttonVariants,
  DealStatusBadge,
  DeliverableStatusBadge,
  EmptyState,
  SectionHeader,
  StatCard,
  SurfaceCard,
} from "@/components/ui";
import { formatIDR, formatShortDate } from "@/lib/format";
import { DELIVERABLE_TYPE_LABELS } from "@/lib/labels";
import { buildManagerWorkspace, workspaceQueries } from "@/modules/workspace";
import { requireSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Review Queue — DealForge",
  description:
    "Review incoming creator pitches, pin timestamped revision notes to video drafts, and verify live sponsorship deliverables.",
};

export default async function ManagerDashboardPage() {
  const user = await requireSessionUser(["campaign_manager"]);
  const deals = await workspaceQueries.listVisibleDeals(user);
  const workspace = buildManagerWorkspace(deals);

  return (
    <DashboardShell
      user={user}
      title="Campaign Manager — Review Queue"
      subtitle="Review incoming pitches, pin timestamped draft feedback, and verify live deliverables."
      activeDealHref={workspace.activeDealHref}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Pitches Awaiting Review"
          value={workspace.submittedCount}
          tone={workspace.submittedCount > 0 ? "accent" : "default"}
          icon={<Clock aria-hidden="true" className="h-4 w-4 text-accent" />}
        />
        <StatCard
          label="Deals in Production"
          value={workspace.activeCount}
          icon={
            <CheckCircle2
              aria-hidden="true"
              className="h-4 w-4 text-verified"
            />
          }
        />
        <StatCard
          label="Deliverables Needing Action"
          value={workspace.revisionDeliverables.length}
          tone={
            workspace.revisionDeliverables.length > 0 ? "warning" : "default"
          }
          icon={
            <MessageSquareWarning
              aria-hidden="true"
              className="h-4 w-4 text-warning"
            />
          }
        />
      </div>

      <SurfaceCard id="deals">
        <SectionHeader
          title={`All Deals & Review Status (${workspace.deals.length})`}
          subtitle="Open any Deal Room to review pitches, define deliverables, or verify live links."
        />

        {workspace.deals.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No deals in the review queue"
            description="Submitted pitches and active sponsorship deals will appear here once creators start pitching open campaigns."
          />
        ) : (
          <div className="mt-4 divide-y divide-border">
            {workspace.deals.map((deal) => (
              <div
                key={deal.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs tabular-nums text-ink-muted">
                      {deal.code}
                    </span>
                    <DealStatusBadge status={deal.status} />
                  </div>
                  <p className="mt-1 font-display text-sm font-bold text-ink sm:text-base">
                    {deal.title}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Creator: {deal.creator?.name ?? "Creator"} · Brand:{" "}
                    {deal.campaign?.brandName ?? "Brand"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm font-bold tabular-nums text-ink">
                    {formatIDR(deal.agreedAmount)}
                  </span>
                  <Link
                    href={`/deals/${deal.id}`}
                    className={buttonVariants({
                      variant: "secondary",
                      size: "sm",
                      className:
                        "border-accent/25 bg-accent-soft text-accent hover:bg-accent hover:text-accent-foreground",
                    })}
                  >
                    Review Deal
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      <SurfaceCard>
        <SectionHeader
          title={`Deliverables in Review / Revision Cycle (${workspace.revisionDeliverables.length})`}
          subtitle="Prioritized by drafts awaiting your review and upcoming due dates."
        />

        {workspace.revisionDeliverables.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="All caught up on deliverable reviews"
            description="No deliverables are currently waiting for draft review or open revision checks."
          />
        ) : (
          <div className="mt-4 space-y-2.5">
            {workspace.revisionDeliverables.map((del) => (
              <Link
                key={del.id}
                href={`/deals/${del.dealId}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 transition hover:border-accent/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{del.title}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    <span className="font-mono">{del.dealCode}</span> ·{" "}
                    {del.creatorName} · {DELIVERABLE_TYPE_LABELS[del.type]} ·
                    Due {formatShortDate(del.dueDate)}
                  </p>
                </div>
                <DeliverableStatusBadge status={del.status} />
              </Link>
            ))}
          </div>
        )}
      </SurfaceCard>
    </DashboardShell>
  );
}
