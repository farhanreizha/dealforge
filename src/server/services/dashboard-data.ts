import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import {
  activityLogs,
  campaigns,
  creatorProfiles,
  deals,
  deliverables,
  documents,
  payouts,
  revisionNotes,
  users,
} from "@/server/db/schema";
import {
  filterVisibleDeals,
  type DealVisibilityViewer,
} from "@/modules/deals/visibility";

/**
 * Returns deals visible to the given viewer. Draft deals are only returned
 * to the creator who owns them (see `canViewDeal`).
 */
export async function getAllDealsWithContext(viewer: DealVisibilityViewer) {
  const allDeals = filterVisibleDeals(
    await db.select().from(deals).orderBy(desc(deals.updatedAt)),
    viewer
  );
  const allCampaigns = await db.select().from(campaigns);
  const allUsers = await db.select().from(users);
  const allDeliverables = await db.select().from(deliverables);
  const allPayouts = await db.select().from(payouts);
  const allDocs = await db.select().from(documents);

  const campaignMap = new Map(allCampaigns.map((c) => [c.id, c]));
  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  return allDeals.map((deal) => ({
    ...deal,
    campaign: campaignMap.get(deal.campaignId) ?? null,
    creator: userMap.get(deal.creatorId) ?? null,
    deliverables: allDeliverables.filter((d) => d.dealId === deal.id),
    payout: allPayouts.find((p) => p.dealId === deal.id) ?? null,
    documents: allDocs.filter((doc) => doc.dealId === deal.id),
  }));
}

export async function getCreatorMediaKit(userId: string) {
  const [profile] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, userId))
    .limit(1);
  return profile ?? null;
}

export async function getAllCampaigns() {
  return db.select().from(campaigns).orderBy(desc(campaigns.createdAt));
}

export async function getDealRoomById(dealId: string) {
  const [deal] = await db.select().from(deals).where(eq(deals.id, dealId)).limit(1);
  if (!deal) return null;

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, deal.campaignId))
    .limit(1);
  const [creator] = await db
    .select()
    .from(users)
    .where(eq(users.id, deal.creatorId))
    .limit(1);
  const dealDeliverables = await db
    .select()
    .from(deliverables)
    .where(eq(deliverables.dealId, deal.id));
  const allNotes = await db.select().from(revisionNotes);
  const allUsers = await db.select().from(users);
  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  const dealDocs = await db
    .select()
    .from(documents)
    .where(eq(documents.dealId, deal.id));
  const [payout] = await db
    .select()
    .from(payouts)
    .where(eq(payouts.dealId, deal.id))
    .limit(1);
  const logs = await db
    .select()
    .from(activityLogs)
    .where(eq(activityLogs.dealId, deal.id))
    .orderBy(desc(activityLogs.createdAt));

  return {
    ...deal,
    campaign: campaign ?? null,
    creator: creator ?? null,
    deliverables: dealDeliverables.map((del) => ({
      ...del,
      notes: allNotes
        .filter((n) => n.deliverableId === del.id)
        .map((n) => ({
          ...n,
          authorName: userMap.get(n.authorId)?.name ?? "Reviewer",
        })),
    })),
    documents: dealDocs,
    payout: payout ?? null,
    activityLogs: logs.map((l) => ({
      ...l,
      actorName: userMap.get(l.actorId)?.name ?? "System",
      actorRole: userMap.get(l.actorId)?.role ?? "brand_admin",
    })),
  };
}

export async function getDocumentByVerifyHash(verifyHash: string) {
  const [doc] = await db
    .select({
      id: documents.id,
      dealId: documents.dealId,
      docType: documents.docType,
      docNumber: documents.docNumber,
      verifyHash: documents.verifyHash,
      issuedAt: documents.issuedAt,
    })
    .from(documents)
    .where(eq(documents.verifyHash, verifyHash))
    .limit(1);
  if (!doc) return null;

  const [deal] = await db
    .select({
      id: deals.id,
      code: deals.code,
      title: deals.title,
      agreedAmount: deals.agreedAmount,
      status: deals.status,
      campaignId: deals.campaignId,
      creatorId: deals.creatorId,
    })
    .from(deals)
    .where(eq(deals.id, doc.dealId))
    .limit(1);
  if (!deal) return null;

  const [campaign] = await db
    .select({
      brandName: campaigns.brandName,
      title: campaigns.title,
    })
    .from(campaigns)
    .where(eq(campaigns.id, deal.campaignId))
    .limit(1);

  const [creator] = await db
    .select({
      name: users.name,
      organization: users.organization,
    })
    .from(users)
    .where(eq(users.id, deal.creatorId))
    .limit(1);

  const [payout] = await db
    .select({
      grossAmount: payouts.grossAmount,
      taxAmount: payouts.taxAmount,
      netAmount: payouts.netAmount,
      status: payouts.status,
      paidAt: payouts.paidAt,
    })
    .from(payouts)
    .where(eq(payouts.dealId, deal.id))
    .limit(1);

  return {
    ...doc,
    deal: {
      id: deal.id,
      code: deal.code,
      title: deal.title,
      agreedAmount: deal.agreedAmount,
      status: deal.status,
      campaign: campaign ?? null,
      creator: creator ?? null,
      payout: payout ?? null,
    },
  };
}
