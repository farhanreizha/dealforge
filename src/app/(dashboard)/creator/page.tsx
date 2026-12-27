import type { Metadata } from "next";
import {
  CreatorDealsList,
  type CreatorDealCardItem,
} from "@/components/creator-deals-list";
import { CreatorExploreCampaigns } from "@/components/creator-explore-campaigns";
import { CreatorMediaKitPanel } from "@/components/creator-media-kit-panel";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  getDealAttentionMeta,
  parseRateCard,
} from "@/modules/creator/workspace";
import { requireSessionUser } from "@/server/auth/session";
import {
  getAllCampaigns,
  getAllDealsWithContext,
  getCreatorMediaKit,
} from "@/server/services/dashboard-data";

export const metadata: Metadata = {
  title: "Creator Workspace — DealForge",
  description:
    "Track sponsorship deals, resolve timestamped revisions, sync your Media Kit, and pitch open brand campaigns.",
};

export default async function CreatorDashboardPage() {
  const user = await requireSessionUser(["creator"]);
  const [profile, allDeals, allCampaigns] = await Promise.all([
    getCreatorMediaKit(user.id),
    getAllDealsWithContext(user),
    getAllCampaigns(),
  ]);

  const myDeals = allDeals.filter((d) => d.creatorId === user.id);

  const dealCards: CreatorDealCardItem[] = myDeals.map((deal) => ({
    id: deal.id,
    code: deal.code,
    title: deal.title,
    status: deal.status,
    pitchSummary: deal.pitchSummary,
    returnReason: deal.returnReason ?? null,
    agreedAmount: deal.agreedAmount,
    campaignBrandName: deal.campaign?.brandName ?? null,
    campaignTitle: deal.campaign?.title ?? null,
    deliverables: deal.deliverables.map((del) => ({
      id: del.id,
      status: del.status,
    })),
    hasMoU: deal.documents.some((doc) => doc.docType === "mou"),
    payout: deal.payout
      ? {
          status: deal.payout.status,
          netAmount: deal.payout.netAmount,
        }
      : null,
  }));

  const prioritizedDeal = [...dealCards].sort(
    (a, b) =>
      getDealAttentionMeta(a).priorityRank -
      getDealAttentionMeta(b).priorityRank
  )[0];

  const activeDealHref = prioritizedDeal ? `/deals/${prioritizedDeal.id}` : null;
  const rateCard = parseRateCard(profile?.rateCardJson);

  return (
    <DashboardShell
      user={user}
      title="Creator Workspace"
      subtitle="Track sponsorship deliverables, sync your Media Kit, and pitch open brand campaigns."
      activeDealHref={activeDealHref}
    >
      <CreatorDealsList deals={dealCards} />

      <CreatorMediaKitPanel creatorName={user.name} profile={profile} />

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
        rateCard={rateCard}
      />
    </DashboardShell>
  );
}
