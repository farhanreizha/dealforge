import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, Download, FileCheck2, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { DealDeliverablesPanel } from "@/components/deal-deliverables-panel";
import { DealReviewPanel } from "@/components/deal-review-panel";
import {
  DealStatusBadge,
  PayoutStatusBadge,
  SurfaceCard,
} from "@/components/ui";
import {
  formatCompactNumber,
  formatDateTime,
  formatIDR,
  terbilangIDR,
} from "@/lib/format";
import { ROLE_LABELS } from "@/lib/labels";
import {
  resolveDealPayoutSummary,
  workspaceQueries,
} from "@/modules/workspace";
import { getSessionUser, requireSessionUser } from "@/server/auth/session";

const loadDealRoom = cache(async (id: string) => {
  const user = await getSessionUser();
  if (!user) return null;
  // Draft Privacy and ownership are enforced inside the workspace module.
  return workspaceQueries.getDealRoom(user, id);
});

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

  return (
    <DashboardShell
      user={user}
      title={`${deal.code} — ${deal.title}`}
      subtitle={`${deal.campaign?.brandName ?? "Brand"} · ${deal.campaign?.title ?? ""}`}
      activeDealHref={`/deals/${deal.id}`}
    >
      <SurfaceCard className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-2xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <DealStatusBadge status={deal.status} />
            <span className="text-xs text-ink-muted">
              Creator:{" "}
              <strong className="font-semibold text-ink">
                {deal.creator?.name ?? "Creator"}
              </strong>
            </span>
          </div>
          <p className="text-sm leading-relaxed text-ink-secondary">
            {deal.pitchSummary}
          </p>
        </div>

        <div className="text-left sm:text-right">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <DealDeliverablesPanel
            dealId={deal.id}
            dealStatus={deal.status}
            userRole={user.role}
            isCreatorOwner={deal.creatorId === user.id}
            deliverables={deal.deliverables}
          />

          <SurfaceCard>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <Clock aria-hidden="true" className="h-4 w-4 text-accent" />
              Immutable Activity Timeline
            </h2>
            {deal.activityLogs.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                No activity recorded for this deal yet.
              </p>
            ) : (
              <ol className="mt-4 space-y-3 border-l-2 border-border pl-4">
                {deal.activityLogs.map((log) => (
                  <li key={log.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-accent"
                    />
                    <p className="font-mono text-xs font-semibold text-ink">
                      {log.action.replaceAll("_", " ")}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                      {log.summary}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {log.actorName} ({ROLE_LABELS[log.actorRole]}) ·{" "}
                      {formatDateTime(log.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </SurfaceCard>
        </div>

        <div className="space-y-6">
          <SurfaceCard>
            <h2 className="font-display text-sm font-bold text-ink">
              Media Kit Snapshot (Captured at Pitch)
            </h2>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dd className="font-mono text-sm font-bold tabular-nums text-ink">
                  {formatCompactNumber(snapshot.subscriberCount ?? 0)}
                </dd>
                <dt className="mt-0.5 text-[11px] text-ink-muted">Subs</dt>
              </div>
              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dd className="font-mono text-sm font-bold tabular-nums text-ink">
                  {formatCompactNumber(snapshot.avgViews ?? 0)}
                </dd>
                <dt className="mt-0.5 text-[11px] text-ink-muted">Avg Views</dt>
              </div>
              <div className="rounded-xl border border-border bg-surface p-2.5">
                <dd className="font-mono text-sm font-bold tabular-nums text-ink">
                  {snapshot.engagementRate ?? 0}%
                </dd>
                <dt className="mt-0.5 text-[11px] text-ink-muted">ER</dt>
              </div>
            </dl>
          </SurfaceCard>

          <SurfaceCard>
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
              <FileCheck2
                aria-hidden="true"
                className="h-4 w-4 text-verified"
              />
              Verifiable Documents
            </h2>
            <div className="mt-3 space-y-2.5">
              {deal.documents.length === 0 ? (
                <p className="text-xs leading-relaxed text-ink-muted">
                  An MoU PDF with a public QR verification link is automatically
                  issued when Brand Admin locks the deal.
                </p>
              ) : (
                deal.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-verified-border bg-verified-soft/70 px-3.5 py-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">
                          {doc.docType.toUpperCase()} ·{" "}
                          <span className="font-mono">{doc.docNumber}</span>
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-verified">
                          Verification ID: {doc.verifyHash}
                        </p>
                      </div>
                      <ShieldCheck
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-verified"
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <a
                        href={`/api/documents/${doc.id}/pdf`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-band-ink px-3 py-1.5 text-xs font-semibold text-band-ink-foreground transition hover:opacity-90 sm:min-h-9"
                      >
                        <Download aria-hidden="true" className="h-3.5 w-3.5" />
                        Download PDF (QR)
                      </a>
                      <Link
                        href={`/verify/${doc.verifyHash}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-verified-border bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-verified transition hover:bg-surface sm:min-h-9"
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
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-ink">
                Payout Summary
              </h2>
              {payoutSummary.status && (
                <PayoutStatusBadge status={payoutSummary.status} />
              )}
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Gross Deal Value</dt>
                <dd className="font-mono font-semibold tabular-nums text-ink">
                  {formatIDR(payoutSummary.grossAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">
                  {payoutSummary.isPersisted
                    ? "PPh Withholding (2.5%)"
                    : "Estimated PPh (2.5%)"}
                </dt>
                <dd className="font-mono font-semibold tabular-nums text-danger">
                  -{formatIDR(payoutSummary.taxAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-border pt-2.5 text-sm font-bold">
                <dt className="text-ink">Net Creator Payout</dt>
                <dd className="font-mono tabular-nums text-verified">
                  {formatIDR(payoutSummary.netAmount)}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
              {payoutSummary.isPersisted
                ? "Amounts reflect the locked Finance payout ledger record."
                : "Projected net payout once all deliverables pass Live Verification."}
            </p>
          </SurfaceCard>
        </div>
      </div>
    </DashboardShell>
  );
}
