import type { Metadata } from "next";
import { CreatorDealsList } from "@/components/creator-deals-list";
import { CreatorExploreCampaigns } from "@/components/creator-explore-campaigns";
import { CreatorMediaKitPanel } from "@/components/creator-media-kit-panel";
import { DashboardShell } from "@/components/dashboard-shell";
import { buildCreatorWorkspace, workspaceQueries } from "@/modules/workspace";
import { requireSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Creator Workspace — DealForge",
  description:
    "Track sponsorship deals, resolve timestamped revisions, sync your Media Kit, and pitch open brand campaigns.",
};

export default async function CreatorDashboardPage() {
  const user = await requireSessionUser(["creator"]);
  const [profile, myDeals, allCampaigns] = await Promise.all([
    workspaceQueries.getCreatorMediaKit(user),
    workspaceQueries.listVisibleDeals(user),
    workspaceQueries.listCampaigns(),
  ]);

  const workspace = buildCreatorWorkspace(myDeals, profile);

  return (
    <DashboardShell
      user={user}
      title="Creator Workspace"
      subtitle="Track sponsorship deliverables, sync your Media Kit, and pitch open brand campaigns."
      activeDealHref={workspace.activeDealHref}
    >
      <CreatorDealsList deals={workspace.dealCards} />

      <CreatorMediaKitPanel creatorName={user.name} profile={profile} />

      <CreatorExploreCampaigns
        campaigns={allCampaigns}
        mediaKit={workspace.mediaKitSummary}
        rateCard={workspace.rateCard}
      />
    </DashboardShell>
  );
}
