import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createWorkspaceQueries,
  type WorkspaceViewer,
} from "@/modules/workspace";
import {
  DEFAULT_TEST_NOW,
  seedActivityLog,
  seedCampaign,
  seedCreatorProfile,
  seedDeal,
  seedDeliverable,
  seedDocument,
  seedPayout,
  seedRevisionNote,
  seedUsers,
  TEST_ACTORS,
} from "../helpers/fixtures";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const NOW = DEFAULT_TEST_NOW;

const CREATOR = TEST_ACTORS.creator;
const OTHER_CREATOR = TEST_ACTORS.otherCreator;
const MANAGER = TEST_ACTORS.manager;
const BRAND_ADMIN = TEST_ACTORS.brandAdmin;
const FINANCE = TEST_ACTORS.finance;

describe("Workspace queries (in-memory SQLite)", () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = await createTestDb();

    await seedUsers(
      ctx.db,
      [CREATOR, OTHER_CREATOR, MANAGER, BRAND_ADMIN, FINANCE],
      { now: NOW }
    );
    await seedCreatorProfile(ctx.db, {
      id: "prof_1",
      userId: CREATOR.id,
      niche: "Tech",
    });
    await seedCampaign(ctx.db, {
      id: "cmp_1",
      brandAdminId: BRAND_ADMIN.id,
      title: "Keyboard Launch",
      brief: "Review video.",
      createdAt: "2026-06-01T00:00:00.000Z",
    });
    await seedCampaign(ctx.db, {
      id: "cmp_2",
      brandAdminId: BRAND_ADMIN.id,
      brandName: "Lumio",
      title: "Lamp Launch",
      category: "Home",
      brief: "Unboxing.",
      totalBudget: 5_000_000,
      startDate: "2026-06-05",
      endDate: "2026-07-05",
      createdAt: "2026-06-05T00:00:00.000Z",
    });

    await seedDeal(ctx.db, {
      id: "deal_active",
      code: "DF-2026-001",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      status: "active",
      mediaKitSnapshotJson: JSON.stringify({
        subscriberCount: 250_000,
        capturedAt: NOW,
      }),
      updatedAt: "2026-06-27T00:00:00.000Z",
    });
    await seedDeal(ctx.db, {
      id: "deal_paid",
      code: "DF-2026-002",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      status: "paid",
      mediaKitSnapshotJson: "{not valid json",
      updatedAt: "2026-06-28T00:00:00.000Z",
    });
    await seedDeal(ctx.db, {
      id: "deal_draft",
      code: "DF-2026-003",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      status: "draft",
      updatedAt: "2026-06-29T00:00:00.000Z",
    });
    await seedDeal(ctx.db, {
      id: "deal_other",
      code: "DF-2026-004",
      campaignId: "cmp_1",
      creatorId: OTHER_CREATOR.id,
      status: "active",
      updatedAt: "2026-06-26T00:00:00.000Z",
    });

    await seedDeliverable(ctx.db, {
      id: "del_1",
      dealId: "deal_active",
      title: "Review Video",
      status: "revision_requested",
    });
    await seedRevisionNote(ctx.db, {
      id: "note_1",
      deliverableId: "del_1",
      authorId: MANAGER.id,
    });
    await seedDocument(ctx.db, {
      id: "doc_1",
      dealId: "deal_active",
      docType: "mou",
      docNumber: "MOU/DF/2026/06/0001",
      verifyHash: "df-mou-aaaaaaaa",
    });
    await seedPayout(ctx.db, {
      id: "pay_1",
      dealId: "deal_paid",
      grossAmount: 10_000_000,
      taxAmount: 250_000,
      netAmount: 9_750_000,
      status: "paid",
    });
    await seedActivityLog(ctx.db, {
      id: "log_1",
      dealId: "deal_active",
      actorId: BRAND_ADMIN.id,
      action: "DEAL_LOCKED_MOU_ISSUED",
      summary: "Locked.",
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
