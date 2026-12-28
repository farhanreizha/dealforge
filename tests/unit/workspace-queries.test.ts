import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createWorkspaceQueries,
  type WorkspaceViewer,
} from "@/modules/workspace";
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
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const NOW = "2026-06-28T09:00:00.000Z";

const CREATOR: WorkspaceViewer = { id: "usr_creator_1", role: "creator" };
const OTHER_CREATOR: WorkspaceViewer = { id: "usr_creator_2", role: "creator" };
const MANAGER: WorkspaceViewer = { id: "usr_manager_1", role: "campaign_manager" };
const BRAND_ADMIN: WorkspaceViewer = { id: "usr_brand_1", role: "brand_admin" };
const FINANCE: WorkspaceViewer = { id: "usr_finance_1", role: "finance" };

describe("Workspace queries (in-memory SQLite)", () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = await createTestDb();

    const person = (v: WorkspaceViewer, name: string, organization = "DealForge") => ({
      id: v.id,
      name,
      email: `${v.id}@dealforge.dev`,
      passwordHash: "secret-bcrypt-hash",
      role: v.role,
      organization,
      createdAt: NOW,
      updatedAt: NOW,
    });

    await ctx.db.insert(users).values([
      person(CREATOR, "Raka Tech", "Raka Media Studio"),
      person(OTHER_CREATOR, "Sinta Lifestyle", "Sinta Creative"),
      person(MANAGER, "Dina Manager"),
      person(BRAND_ADMIN, "Nadia Brand"),
      person(FINANCE, "Budi Finance"),
    ]);

    await ctx.db.insert(creatorProfiles).values({
      id: "prof_1",
      userId: CREATOR.id,
      niche: "Tech",
      youtubeHandle: "@rakatech",
      subscriberCount: 250_000,
      avgViews: 42_000,
      engagementRate: 5.4,
    });

    await ctx.db.insert(campaigns).values([
      {
        id: "cmp_1",
        brandAdminId: BRAND_ADMIN.id,
        brandName: "Kinetix",
        title: "Keyboard Launch",
        category: "Tech",
        brief: "Review video.",
        totalBudget: 20_000_000,
        spentBudget: 0,
        status: "open",
        startDate: "2026-06-01",
        endDate: "2026-07-01",
        createdAt: "2026-06-01T00:00:00.000Z",
      },
      {
        id: "cmp_2",
        brandAdminId: BRAND_ADMIN.id,
        brandName: "Lumio",
        title: "Lamp Launch",
        category: "Home",
        brief: "Unboxing.",
        totalBudget: 5_000_000,
        spentBudget: 0,
        status: "open",
        startDate: "2026-06-05",
        endDate: "2026-07-05",
        createdAt: "2026-06-05T00:00:00.000Z",
      },
    ]);

    const deal = (
      id: string,
      code: string,
      creatorId: string,
      status: "draft" | "active" | "paid",
      updatedAt: string
    ) => ({
      id,
      code,
      campaignId: "cmp_1",
      creatorId,
      title: `Deal ${code}`,
      pitchSummary: "Summary",
      agreedAmount: 10_000_000,
      status,
      mediaKitSnapshotJson:
        id === "deal_active"
          ? JSON.stringify({ subscriberCount: 250_000, capturedAt: NOW })
          : id === "deal_paid"
            ? "{not valid json"
            : "{}",
      createdAt: NOW,
      updatedAt,
    });

    await ctx.db.insert(deals).values([
      deal("deal_active", "DF-2026-001", CREATOR.id, "active", "2026-06-27T00:00:00.000Z"),
      deal("deal_paid", "DF-2026-002", CREATOR.id, "paid", "2026-06-28T00:00:00.000Z"),
      deal("deal_draft", "DF-2026-003", CREATOR.id, "draft", "2026-06-29T00:00:00.000Z"),
      deal("deal_other", "DF-2026-004", OTHER_CREATOR.id, "active", "2026-06-26T00:00:00.000Z"),
    ]);

    await ctx.db.insert(deliverables).values({
      id: "del_1",
      dealId: "deal_active",
      type: "youtube_video",
      title: "Review Video",
      status: "revision_requested",
      dueDate: "2026-07-01",
      updatedAt: NOW,
    });

    await ctx.db.insert(revisionNotes).values({
      id: "note_1",
      deliverableId: "del_1",
      authorId: MANAGER.id,
      timestampRef: "01:15",
      comment: "Clarify the warranty.",
      isResolved: false,
      createdAt: NOW,
    });

    await ctx.db.insert(documents).values({
      id: "doc_1",
      dealId: "deal_active",
      docType: "mou",
      docNumber: "MOU/DF/2026/06/0001",
      verifyHash: "df-mou-aaaaaaaa",
      issuedAt: NOW,
    });

    await ctx.db.insert(payouts).values({
      id: "pay_1",
      dealId: "deal_paid",
      grossAmount: 10_000_000,
      taxAmount: 250_000,
      netAmount: 9_750_000,
      status: "paid",
      createdAt: NOW,
    });

    await ctx.db.insert(activityLogs).values({
      id: "log_1",
      dealId: "deal_active",
      actorId: BRAND_ADMIN.id,
      action: "DEAL_LOCKED_MOU_ISSUED",
      summary: "Locked.",
      createdAt: NOW,
    });
  });

  afterEach(() => {
    ctx.close();
  });

  it("scopes listVisibleDeals by Draft Privacy and Creator ownership, newest-updated first", async () => {
    const ws = createWorkspaceQueries({ db: ctx.db });

    const ownDeals = await ws.listVisibleDeals(CREATOR);
    expect(ownDeals.map((d) => d.id)).toEqual([
      "deal_draft",
      "deal_paid",
      "deal_active",
    ]);

    const otherDeals = await ws.listVisibleDeals(OTHER_CREATOR);
    expect(otherDeals.map((d) => d.id)).toEqual(["deal_other"]);

    for (const reviewer of [MANAGER, BRAND_ADMIN, FINANCE]) {
      const list = await ws.listVisibleDeals(reviewer);
      expect(list.map((d) => d.id)).toEqual([
        "deal_paid",
        "deal_active",
        "deal_other",
      ]);
    }
  });

  it("attaches campaign, creator, deliverables, payout, and documents without leaking credentials", async () => {
    const ws = createWorkspaceQueries({ db: ctx.db });

    const list = await ws.listVisibleDeals(BRAND_ADMIN);
    const active = list.find((d) => d.id === "deal_active");
    const paid = list.find((d) => d.id === "deal_paid");

    expect(active?.campaign?.brandName).toBe("Kinetix");
    expect(active?.creator).toEqual({
      id: CREATOR.id,
      name: "Raka Tech",
      organization: "Raka Media Studio",
    });
    expect(active?.deliverables.map((d) => d.id)).toEqual(["del_1"]);
    expect(active?.documents.map((d) => d.docNumber)).toEqual([
      "MOU/DF/2026/06/0001",
    ]);
    expect(active?.payout).toBeNull();
    expect(paid?.payout?.netAmount).toBe(9_750_000);

    const serialized = JSON.stringify(list);
    expect(serialized).not.toContain("secret-bcrypt-hash");
    expect(serialized).not.toContain("@dealforge.dev");
  });

  it("returns an empty list for a viewer who can see nothing", async () => {
    const ws = createWorkspaceQueries({ db: ctx.db });
    const nobody: WorkspaceViewer = { id: "usr_new_creator", role: "creator" };
    expect(await ws.listVisibleDeals(nobody)).toEqual([]);
  });

  it("returns a Deal Room with notes, activity actors, and a parsed Media Kit Snapshot", async () => {
    const ws = createWorkspaceQueries({ db: ctx.db });

    const room = await ws.getDealRoom(MANAGER, "deal_active");
    expect(room).not.toBeNull();
    if (!room) return;

    expect(room.mediaKitSnapshot).toMatchObject({ subscriberCount: 250_000 });
    expect(room.deliverables).toHaveLength(1);
    expect(room.deliverables[0].notes).toEqual([
      expect.objectContaining({ id: "note_1", authorName: "Dina Manager" }),
    ]);
    expect(room.activityLogs).toEqual([
      expect.objectContaining({
        id: "log_1",
        actorName: "Nadia Brand",
        actorRole: "brand_admin",
      }),
    ]);
    expect(room.creator?.name).toBe("Raka Tech");
    expect(JSON.stringify(room)).not.toContain("secret-bcrypt-hash");
  });

  it("tolerates a malformed Media Kit Snapshot and a deal with no deliverables", async () => {
    const ws = createWorkspaceQueries({ db: ctx.db });

    const room = await ws.getDealRoom(FINANCE, "deal_paid");
    expect(room?.mediaKitSnapshot).toEqual({});
    expect(room?.deliverables).toEqual([]);
    expect(room?.payout?.status).toBe("paid");
  });

  it("hides missing, draft, and other-creator Deal Rooms behind the same null", async () => {
    const ws = createWorkspaceQueries({ db: ctx.db });

    expect(await ws.getDealRoom(BRAND_ADMIN, "deal_missing")).toBeNull();
    expect(await ws.getDealRoom(BRAND_ADMIN, "deal_draft")).toBeNull();
    expect(await ws.getDealRoom(MANAGER, "deal_draft")).toBeNull();
    expect(await ws.getDealRoom(FINANCE, "deal_draft")).toBeNull();
    expect(await ws.getDealRoom(OTHER_CREATOR, "deal_active")).toBeNull();

    // The owning creator can open their own draft
    expect((await ws.getDealRoom(CREATOR, "deal_draft"))?.id).toBe("deal_draft");
  });

  it("lists campaigns newest first and returns only the viewer's own Media Kit", async () => {
    const ws = createWorkspaceQueries({ db: ctx.db });

    expect((await ws.listCampaigns()).map((c) => c.id)).toEqual(["cmp_2", "cmp_1"]);

    expect((await ws.getCreatorMediaKit(CREATOR))?.youtubeHandle).toBe("@rakatech");
    expect(await ws.getCreatorMediaKit(OTHER_CREATOR)).toBeNull();
    expect(await ws.getCreatorMediaKit(BRAND_ADMIN)).toBeNull();
  });
});
