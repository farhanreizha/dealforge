import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CreatorExploreCampaigns } from "@/components/creator-explore-campaigns";
import { CreatorMediaKitPanel } from "@/components/creator-media-kit-panel";
import { DashboardShell } from "@/components/dashboard-shell";
import { DealStatusBadge } from "@/components/status-badge";
import { formatIDR } from "@/lib/format";
import { requireSessionUser } from "@/server/auth/session";
import {
  getAllCampaigns,
  getAllDealsWithContext,
  getCreatorMediaKit,
} from "@/server/services/dashboard-data";

export default async function CreatorDashboardPage() {
  const user = await requireSessionUser(["creator"]);
  const [profile, allDeals, allCampaigns] = await Promise.all([
    getCreatorMediaKit(user.id),
    getAllDealsWithContext(user),
    getAllCampaigns(),
  ]);

  const myDeals = allDeals.filter((d) => d.creatorId === user.id);

  return (
    <DashboardShell
      user={user}
      title="Creator Workspace"
      subtitle="Sync your Media Kit, pitch open brand campaigns, and track sponsorship deals."
    >
      <CreatorMediaKitPanel creatorName={user.name} profile={profile} />

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          My Sponsorship Deals ({myDeals.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {myDeals.map((deal) => (
            <Link
              key={deal.id}
              href={`/deals/${deal.id}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-slate-500">{deal.code}</p>
                  <h3 className="mt-1 font-semibold text-slate-900 group-hover:text-indigo-600">
                    {deal.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {deal.campaign?.brandName} · {deal.campaign?.title}
                  </p>
                </div>
                <DealStatusBadge status={deal.status} />
              </div>
              <p className="mt-3 line-clamp-2 text-xs text-slate-600">
                {deal.pitchSummary || "Draft pitch — open to complete and submit."}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-sm font-bold text-slate-900">
                  {formatIDR(deal.agreedAmount)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
                  Open Deal Room
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <CreatorExploreCampaigns
        campaigns={allCampaigns}
        mediaKit={
          profile
            ? {
                youtubeHandle: profile.youtubeHandle,
                subscriberCount: profile.subscriberCount,
                avgViews: profile.avgViews,
                engagementRate: profile.engagementRate,
              }
            : null
        }
      />
    </DashboardShell>
  );
}
