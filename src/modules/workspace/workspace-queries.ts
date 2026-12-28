import { asc, desc, eq, inArray, ne } from "drizzle-orm";
import {
  canViewDeal,
  filterVisibleDeals,
  type DealVisibilityViewer,
} from "@/modules/deals/visibility";
import type { DealForgeDb } from "@/server/db";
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
  type UserRole,
} from "@/server/db/schema";

/** Anyone reading the workspace must identify themselves; visibility is enforced inside the module. */
export type WorkspaceViewer = DealVisibilityViewer;

export type CampaignRecord = typeof campaigns.$inferSelect;
export type CreatorProfileRecord = typeof creatorProfiles.$inferSelect;
export type DealRecord = typeof deals.$inferSelect;
export type DeliverableRecord = typeof deliverables.$inferSelect;
export type DocumentRecord = typeof documents.$inferSelect;
export type PayoutRecord = typeof payouts.$inferSelect;
export type RevisionNoteRecord = typeof revisionNotes.$inferSelect;
export type ActivityLogRecord = typeof activityLogs.$inferSelect;

/** Public-safe creator projection (never includes email or passwordHash). */
export interface WorkspaceCreator {
  id: string;
  name: string;
  organization: string;
}

export interface WorkspaceDeal extends DealRecord {
  campaign: CampaignRecord | null;
  creator: WorkspaceCreator | null;
  deliverables: DeliverableRecord[];
  payout: PayoutRecord | null;
  documents: DocumentRecord[];
}

export interface MediaKitSnapshot {
  youtubeHandle?: string | null;
  niche?: string;
  subscriberCount?: number;
  avgViews?: number;
  engagementRate?: number;
  capturedAt?: string;
}

export interface DealRoomDeliverable extends DeliverableRecord {
  notes: Array<RevisionNoteRecord & { authorName: string }>;
}

export interface DealRoomActivityLog extends ActivityLogRecord {
  actorName: string;
  actorRole: UserRole;
}

export interface DealRoom extends DealRecord {
  campaign: CampaignRecord | null;
  creator: WorkspaceCreator | null;
  /** Parsed `mediaKitSnapshotJson`; `{}` when empty or malformed. */
  mediaKitSnapshot: MediaKitSnapshot;
  deliverables: DealRoomDeliverable[];
  documents: DocumentRecord[];
  payout: PayoutRecord | null;
  activityLogs: DealRoomActivityLog[];
}

export interface WorkspaceQueriesDeps {
  db: DealForgeDb;
}

export interface WorkspaceQueries {
  /**
   * Deals the viewer is allowed to see, newest-updated first, with campaign, creator,
   * deliverables, payout, and documents attached. Draft Privacy and Creator ownership
   * are enforced inside the module; callers cannot opt out.
   */
  listVisibleDeals(viewer: WorkspaceViewer): Promise<WorkspaceDeal[]>;

  /**
   * One Deal Room for the viewer, or `null` when the deal does not exist or is not visible
   * to this viewer (indistinguishable by design, so draft existence is never disclosed).
   */
  getDealRoom(viewer: WorkspaceViewer, dealId: string): Promise<DealRoom | null>;

  /** All campaigns, newest first. */
  listCampaigns(): Promise<CampaignRecord[]>;

  /** The viewer's own Media Kit profile, or `null` when none exists. */
  getCreatorMediaKit(viewer: WorkspaceViewer): Promise<CreatorProfileRecord | null>;
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function groupBy<T>(items: T[], keyOf: (item: T) => string): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const list = grouped.get(key);
    if (list) {
      list.push(item);
    } else {
      grouped.set(key, [item]);
    }
  }
  return grouped;
}

function parseSnapshot(json: string | null | undefined): MediaKitSnapshot {
  try {
    const parsed: unknown = JSON.parse(json || "{}");
    return parsed && typeof parsed === "object" ? (parsed as MediaKitSnapshot) : {};
  } catch {
    return {};
  }
}

export function createWorkspaceQueries(
  deps: WorkspaceQueriesDeps
): WorkspaceQueries {
  const { db } = deps;

  return {
    async listVisibleDeals(viewer) {
      // Scope in SQL; canViewDeal remains the authoritative guard below.
      const scope =
        viewer.role === "creator"
          ? eq(deals.creatorId, viewer.id)
          : ne(deals.status, "draft");

      const visibleDeals = filterVisibleDeals(
        await db
          .select()
          .from(deals)
          .where(scope)
          .orderBy(desc(deals.updatedAt)),
        viewer
      );
      if (visibleDeals.length === 0) return [];

      const dealIds = visibleDeals.map((d) => d.id);
      const campaignIds = unique(visibleDeals.map((d) => d.campaignId));
      const creatorIds = unique(visibleDeals.map((d) => d.creatorId));

      const [campaignRows, creatorRows, deliverableRows, payoutRows, documentRows] =
        await Promise.all([
          db.select().from(campaigns).where(inArray(campaigns.id, campaignIds)),
          db
            .select({
              id: users.id,
              name: users.name,
              organization: users.organization,
            })
            .from(users)
            .where(inArray(users.id, creatorIds)),
          db
            .select()
            .from(deliverables)
            .where(inArray(deliverables.dealId, dealIds)),
          db.select().from(payouts).where(inArray(payouts.dealId, dealIds)),
          db.select().from(documents).where(inArray(documents.dealId, dealIds)),
        ]);

      const campaignMap = new Map(campaignRows.map((c) => [c.id, c]));
      const creatorMap = new Map(creatorRows.map((u) => [u.id, u]));
      const payoutMap = new Map(payoutRows.map((p) => [p.dealId, p]));
      const deliverablesByDeal = groupBy(deliverableRows, (d) => d.dealId);
      const documentsByDeal = groupBy(documentRows, (doc) => doc.dealId);

      return visibleDeals.map((deal) => ({
        ...deal,
        campaign: campaignMap.get(deal.campaignId) ?? null,
        creator: creatorMap.get(deal.creatorId) ?? null,
        deliverables: deliverablesByDeal.get(deal.id) ?? [],
        payout: payoutMap.get(deal.id) ?? null,
        documents: documentsByDeal.get(deal.id) ?? [],
      }));
    },

    async getDealRoom(viewer, dealId) {
      const [deal] = await db
        .select()
        .from(deals)
        .where(eq(deals.id, dealId))
        .limit(1);
      if (!deal || !canViewDeal(deal, viewer)) return null;

      const [
        [campaign],
        [creator],
        dealDeliverables,
        dealDocuments,
        [payout],
        logs,
      ] = await Promise.all([
        db
          .select()
          .from(campaigns)
          .where(eq(campaigns.id, deal.campaignId))
          .limit(1),
        db
          .select({
            id: users.id,
            name: users.name,
            organization: users.organization,
          })
          .from(users)
          .where(eq(users.id, deal.creatorId))
          .limit(1),
        db
          .select()
          .from(deliverables)
          .where(eq(deliverables.dealId, deal.id))
          .orderBy(asc(deliverables.dueDate), asc(deliverables.id)),
        db.select().from(documents).where(eq(documents.dealId, deal.id)),
        db.select().from(payouts).where(eq(payouts.dealId, deal.id)).limit(1),
        db
          .select()
          .from(activityLogs)
          .where(eq(activityLogs.dealId, deal.id))
          .orderBy(desc(activityLogs.createdAt)),
      ]);

      const notes =
        dealDeliverables.length > 0
          ? await db
              .select()
              .from(revisionNotes)
              .where(
                inArray(
                  revisionNotes.deliverableId,
                  dealDeliverables.map((d) => d.id)
                )
              )
              .orderBy(asc(revisionNotes.createdAt), asc(revisionNotes.id))
          : [];

      const personIds = unique([
        ...notes.map((n) => n.authorId),
        ...logs.map((l) => l.actorId),
      ]);
      const people =
        personIds.length > 0
          ? await db
              .select({ id: users.id, name: users.name, role: users.role })
              .from(users)
              .where(inArray(users.id, personIds))
          : [];
      const personMap = new Map(people.map((p) => [p.id, p]));
      const notesByDeliverable = groupBy(notes, (n) => n.deliverableId);

      return {
        ...deal,
        campaign: campaign ?? null,
        creator: creator ?? null,
        mediaKitSnapshot: parseSnapshot(deal.mediaKitSnapshotJson),
        deliverables: dealDeliverables.map((del) => ({
          ...del,
          notes: (notesByDeliverable.get(del.id) ?? []).map((n) => ({
            ...n,
            authorName: personMap.get(n.authorId)?.name ?? "Reviewer",
          })),
        })),
        documents: dealDocuments,
        payout: payout ?? null,
        activityLogs: logs.map((l) => ({
          ...l,
          actorName: personMap.get(l.actorId)?.name ?? "System",
          actorRole: personMap.get(l.actorId)?.role ?? "brand_admin",
        })),
      };
    },

    async listCampaigns() {
      return db.select().from(campaigns).orderBy(desc(campaigns.createdAt));
    },

    async getCreatorMediaKit(viewer) {
      if (viewer.role !== "creator") return null;
      const [profile] = await db
        .select()
        .from(creatorProfiles)
        .where(eq(creatorProfiles.userId, viewer.id))
        .limit(1);
      return profile ?? null;
    },
  };
}
