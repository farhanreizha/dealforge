import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { BrandCampaignsManager } from "@/components/brand-campaigns-manager";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  buttonVariants,
  DealStatusBadge,
  EmptyState,
  SectionHeader,
  SurfaceCard,
} from "@/components/ui";
import { formatIDR } from "@/lib/format";
import { buildBrandWorkspace, workspaceQueries } from "@/modules/workspace";
import { requireSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Brand Campaigns — DealForge",
  description:
    "Manage sponsorship campaigns, monitor budget utilization, lock approved deals, and access verifiable MoU documents.",
};

export default async function BrandAdminDashboardPage() {
  const user = await requireSessionUser(["brand_admin"]);
  const [campaigns, deals] = await Promise.all([
    workspaceQueries.listCampaigns(),
    workspaceQueries.listVisibleDeals(user),
  ]);

  const workspace = buildBrandWorkspace(deals, campaigns);

  return (
    <DashboardShell
      user={user}
      title="Brand Admin — Campaigns & Deal Approvals"
      subtitle="Manage sponsorship campaigns, lock deals with auto-issued MoUs, and monitor budget utilization."
      activeDealHref={workspace.activeDealHref}
    >
      <BrandCampaignsManager
        campaigns={campaigns}
        defaultBrandName={user.organization}
        currentUserId={user.id}
      />

      <SurfaceCard id="deals">
        <SectionHeader
          title={`Deals & Verifiable MoU Documents (${workspace.deals.length})`}
          subtitle="Review incoming creator pitches, lock approved deals, and open public MoU verification records."
        />

        {workspace.deals.length === 0 ? (
          <EmptyState
            className="mt-4"
            title="No sponsorship deals yet"
            description="Once creators submit pitches against your open campaigns, they will appear here for review and Deal Lock."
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
                    Creator: {deal.creatorName} ·{" "}
                    <span className="font-mono font-semibold tabular-nums text-ink-secondary">
                      {formatIDR(deal.agreedAmount)}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {deal.mou && (
                    <Link
                      href={`/verify/${deal.mou.verifyHash}`}
                      className={buttonVariants({
                        variant: "secondary",
                        size: "sm",
                        className:
                          "border-verified-border bg-verified-soft text-verified hover:opacity-90",
                      })}
                    >
                      <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                      {deal.mou.docNumber}
                    </Link>
                  )}
                  <Link
                    href={`/deals/${deal.id}`}
                    className={buttonVariants({ variant: "ink", size: "sm" })}
                  >
                    {deal.status === "submitted"
                      ? "Review & Lock"
                      : "Open Deal"}
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>
    </DashboardShell>
  );
}
