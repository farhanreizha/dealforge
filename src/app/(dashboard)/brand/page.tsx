import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { BrandCampaignsManager } from "@/components/brand-campaigns-manager";
import { DashboardShell } from "@/components/dashboard-shell";
import { DealStatusBadge } from "@/components/status-badge";
import { formatIDR } from "@/lib/format";
import { workspaceQueries } from "@/modules/workspace";
import { requireSessionUser } from "@/server/auth/session";

export default async function BrandAdminDashboardPage() {
  const user = await requireSessionUser(["brand_admin"]);
  const [campaigns, deals] = await Promise.all([
    workspaceQueries.listCampaigns(),
    workspaceQueries.listVisibleDeals(user),
  ]);

  return (
    <DashboardShell
      user={user}
      title="Brand Admin — Campaigns & Deal Approvals"
      subtitle="Manage sponsorship campaigns, lock deals with auto-issued MoUs, and monitor budget utilization."
    >
      <BrandCampaignsManager
        campaigns={campaigns}
        defaultBrandName={user.organization}
        currentUserId={user.id}
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-bold text-slate-900">
          Deals & Verifiable MoU Documents
        </h2>
        <div className="mt-4 divide-y divide-slate-100">
          {deals.map((deal) => {
            const mou = deal.documents.find((d) => d.docType === "mou");
            return (
              <div
                key={deal.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{deal.code}</span>
                    <DealStatusBadge status={deal.status} />
                  </div>
                  <p className="mt-1 font-semibold text-slate-900">{deal.title}</p>
                  <p className="text-xs text-slate-500">
                    Creator: {deal.creator?.name} · {formatIDR(deal.agreedAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {mou && (
                    <Link
                      href={`/verify/${mou.verifyHash}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {mou.docNumber}
                    </Link>
                  )}
                  <Link
                    href={`/deals/${deal.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {deal.status === "submitted" ? "Review & Lock" : "Open Deal"}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </DashboardShell>
  );
}
