import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Download,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { DealDeliverablesPanel } from "@/components/deal-deliverables-panel";
import { DealReviewPanel } from "@/components/deal-review-panel";
import {
  Badge,
  buttonVariants,
  DealStatusBadge,
  EmptyState,
  LedgerList,
  MetricStrip,
  PayoutStatusBadge,
  SectionHeader,
  Stepper,
  SurfaceCard,
  Timeline,
  type StepItem,
  type TimelineTone,
} from "@/components/ui";
import {
  formatCompactNumber,
  formatDateTime,
  formatIDR,
  terbilangIDR,
} from "@/lib/format";
import { ROLE_LABELS } from "@/lib/labels";
import { ROLE_HOME_PATH } from "@/modules/auth/redirect";
import {
  resolveDealPayoutSummary,
  workspaceQueries,
} from "@/modules/workspace";
import { getSessionUser, requireSessionUser } from "@/server/auth/session";
import type { DealStatus } from "@/server/db/schema";

const loadDealRoom = cache(async (id: string) => {
  const user = await getSessionUser();
  if (!user) return null;
  // Draft Privacy and ownership are enforced inside the workspace module.
  return workspaceQueries.getDealRoom(user, id);
});

function getDealLifecycleSteps(status: DealStatus): StepItem[] {
  if (status === "returned") {
    return [
      { id: "pitch", label: "Pitch", status: "complete" },
      { id: "review", label: "Returned for Revision", status: "warning" },
      { id: "active", label: "Active Production", status: "upcoming" },
      { id: "finance", label: "Ready for Finance", status: "upcoming" },
      { id: "paid", label: "Paid", status: "upcoming" },
    ];
  }

  if (status === "rejected") {
    return [
      { id: "pitch", label: "Pitch", status: "complete" },
      { id: "review", label: "Rejected", status: "danger" },
      { id: "active", label: "Active Production", status: "upcoming" },
      { id: "finance", label: "Ready for Finance", status: "upcoming" },
      { id: "paid", label: "Paid", status: "upcoming" },
    ];
  }

  const order: DealStatus[] = [
    "draft",
    "submitted",
    "active",
    "ready_for_finance",
    "paid",
  ];
  const currentIndex = Math.max(0, order.indexOf(status));

  const stages: Array<{ id: string; label: string }> = [
    { id: "pitch", label: "Pitch" },
    { id: "review", label: "In Review" },
    { id: "active", label: "Active Production" },
    { id: "finance", label: "Ready for Finance" },
    { id: "paid", label: "Paid" },
  ];

  return stages.map((stage, idx) => {
    if (status === "paid") {
      return { ...stage, status: "complete" };
    }
    if (idx < currentIndex) {
      return { ...stage, status: "complete" };
    }
    if (idx === currentIndex) {
      return { ...stage, status: "current" };
    }
    return { ...stage, status: "upcoming" };
  });
}

function getActivityTone(action: string): TimelineTone {
  const upper = action.toUpperCase();
  if (
    upper.includes("LOCK") ||
    upper.includes("APPROV") ||
    upper.includes("VERIF") ||
    upper.includes("PAID") ||
    upper.includes("ISSUED")
  ) {
    return "verified";
  }
  if (upper.includes("RETURN") || upper.includes("REVISION")) {
    return "warning";
  }
  if (upper.includes("REJECT")) {
    return "danger";
  }
  return "accent";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const deal = await loadDealRoom(id);

  if (!deal) {
    return {
      title: "Deal Room — DealForge",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${deal.code} — ${deal.title} | DealForge`,
    description: `${deal.campaign?.brandName ?? "Brand"} sponsorship Deal Room for ${deal.code}.`,
    robots: { index: false, follow: false },
  };
}

export default async function DealRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireSessionUser();
  const { id } = await params;
  const deal = await loadDealRoom(id);
  if (!deal) {
    notFound();
  }

  const snapshot = deal.mediaKitSnapshot;
  const payoutSummary = resolveDealPayoutSummary(deal);
  const lifecycleSteps = getDealLifecycleSteps(deal.status);
  const backHref = ROLE_HOME_PATH[user.role];

  return (
    <DashboardShell
      user={user}
      title={`${deal.code} — ${deal.title}`}
      subtitle={`${deal.campaign?.brandName ?? "Brand"} · ${deal.campaign?.title ?? ""}`}
      activeDealHref={`/deals/${deal.id}`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={backHref}
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "-ml-2 text-ink-secondary hover:text-ink",
            })}
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            Back to {ROLE_LABELS[user.role]} Workspace
          </Link>
        </div>

        <SurfaceCard className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <DealStatusBadge status={deal.status} />
                <Badge tone="neutral" size="sm" mono>
                  {deal.code}
                </Badge>
                <span className="text-xs text-ink-muted">
                  Creator:{" "}
                  <strong className="font-semibold text-ink">
                    {deal.creator?.name ?? "Creator"}
                  </strong>
                </span>
              </div>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {deal.pitchSummary ||
                  "No pitch summary provided yet. Complete your proposal below."}
              </p>
            </div>

            <div className="shrink-0 text-left sm:text-right">
              <p className="text-xs font-medium text-ink-muted">
                Agreed Deal Value
              </p>
              <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-ink">
                {formatIDR(deal.agreedAmount)}
              </p>
              <p className="mt-0.5 text-[11px] italic text-ink-muted">
                <span lang="id">{terbilangIDR(deal.agreedAmount)}</span>
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <Stepper
              steps={lifecycleSteps}
              ariaLabel="Deal lifecycle progress"
            />
          </div>
        </SurfaceCard>

        <DealReviewPanel
          dealId={deal.id}
          status={deal.status}
          title={deal.title}
          pitchSummary={deal.pitchSummary}
          agreedAmount={deal.agreedAmount}
          returnReason={deal.returnReason}
          userRole={user.role}
          isCreatorOwner={deal.creatorId === user.id}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.55fr_1fr]">
          <div className="min-w-0 space-y-6">
            <DealDeliverablesPanel
              dealId={deal.id}
              dealStatus={deal.status}
              userRole={user.role}
              isCreatorOwner={deal.creatorId === user.id}
              deliverables={deal.deliverables}
            />

            <SurfaceCard>
              <SectionHeader
                title={
                  <span className="inline-flex items-center gap-2">
                    <Clock
                      aria-hidden="true"
                      className="h-4 w-4 text-accent"
                    />
                    Immutable Activity Timeline
                  </span>
                }
                subtitle="Chronological audit trail of pitch, deliverable, document, and payout events."
              />

              {deal.activityLogs.length === 0 ? (
                <EmptyState
                  className="mt-4"
                  title="No activity recorded yet"
                  description="State transitions, deliverable submissions, and issued documents will appear here."
                />
              ) : (
                <Timeline
                  className="mt-5"
                  items={deal.activityLogs.map((log) => ({
                    id: log.id,
                    title: log.action.replaceAll("_", " "),
                    description: log.summary,
                    meta: `${log.actorName} (${ROLE_LABELS[log.actorRole]}) · ${formatDateTime(log.createdAt)}`,
                    tone: getActivityTone(log.action),
                  }))}
                />
              )}
            </SurfaceCard>
          </div>

          <div className="min-w-0 space-y-6 lg:sticky lg:top-20 lg:self-start">
            <SurfaceCard>
              <SectionHeader
                title="Media Kit Snapshot"
                subtitle="Frozen creator metrics captured at pitch submission."
              />
              <MetricStrip
                className="mt-4"
                items={[
                  {
                    label: "Subscribers",
                    value: formatCompactNumber(snapshot.subscriberCount ?? 0),
                  },
                  {
                    label: "Avg Views",
                    value: formatCompactNumber(snapshot.avgViews ?? 0),
                  },
                  {
                    label: "Engagement",
                    value: `${snapshot.engagementRate ?? 0}%`,
                  },
                ]}
              />
            </SurfaceCard>

            <SurfaceCard>
              <SectionHeader
                title={
                  <span className="inline-flex items-center gap-2">
                    <FileCheck2
                      aria-hidden="true"
                      className="h-4 w-4 text-verified"
                    />
                    Verifiable Documents
                  </span>
                }
                subtitle="PDF contracts and invoices with public QR verification."
              />
              <div className="mt-4 space-y-3">
                {deal.documents.length === 0 ? (
                  <EmptyState
                    title="No documents issued yet"
                    description="An MoU PDF with a public QR verification link is automatically issued when Brand Admin locks the deal."
                  />
                ) : (
                  deal.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-verified-border bg-verified-soft/70 p-3.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone="verified" size="sm" mono>
                              {doc.docType.toUpperCase()}
                            </Badge>
                            <span className="font-mono font-semibold text-ink">
                              {doc.docNumber}
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-verified">
                            Verification ID: {doc.verifyHash}
                          </p>
                        </div>
                        <ShieldCheck
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-verified"
                        />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={`/api/documents/${doc.id}/pdf`}
                          className={buttonVariants({
                            variant: "ink",
                            size: "sm",
                          })}
                        >
                          <Download
                            aria-hidden="true"
                            className="h-3.5 w-3.5"
                          />
                          Download PDF (QR)
                        </a>
                        <Link
                          href={`/verify/${doc.verifyHash}`}
                          className={buttonVariants({
                            variant: "secondary",
                            size: "sm",
                            className:
                              "border-verified-border text-verified hover:bg-surface",
                          })}
                        >
                          Public Verify
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </SurfaceCard>

            <SurfaceCard>
              <SectionHeader
                title="Payout Summary"
                action={
                  payoutSummary.status ? (
                    <PayoutStatusBadge status={payoutSummary.status} />
                  ) : undefined
                }
              />
              <LedgerList
                className="mt-4"
                rows={[
                  {
                    label: "Gross Deal Value",
                    value: formatIDR(payoutSummary.grossAmount),
                  },
                  {
                    label: payoutSummary.isPersisted
                      ? "PPh Withholding (2.5%)"
                      : "Estimated PPh (2.5%)",
                    value: `-${formatIDR(payoutSummary.taxAmount)}`,
                    tone: "danger",
                  },
                  {
                    label: "Net Creator Payout",
                    value: formatIDR(payoutSummary.netAmount),
                    tone: "verified",
                    emphasis: true,
                    dividerTop: true,
                  },
                ]}
              />
              <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                {payoutSummary.isPersisted
                  ? "Amounts reflect the locked Finance payout ledger record."
                  : "Projected net payout once all deliverables pass Live Verification."}
              </p>
            </SurfaceCard>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
