import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createCampaignModule,
  type CampaignActor,
} from "@/modules/campaigns";
import { campaigns, users } from "@/server/db/schema";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const FIXED_NOW = new Date("2026-07-01T08:00:00.000Z");

const BRAND_ADMIN: CampaignActor = {
  id: "usr_brand_1",
  name: "Dimas Wijaya",
  role: "brand_admin",
};

const OTHER_BRAND_ADMIN: CampaignActor = {
  id: "usr_brand_2",
  name: "Rina Brand",
  role: "brand_admin",
};

const CREATOR: CampaignActor = {
  id: "usr_creator_1",
  name: "Raka Pratama",
  role: "creator",
};

const VALID_CAMPAIGN_INPUT = {
  brandName: "NovaGear",
  title: "Q3 Wireless Mouse Launch",
  category: "Tech & Desk Setup",
  brief:
    "Looking for tech reviewers to produce hands-on ergonomic testing and latency benchmarks.",
  totalBudget: 50_000_000,
  startDate: "2026-07-10",
  endDate: "2026-08-31",
};

describe("Campaign module (in-memory SQLite)", () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = await createTestDb();
    const now = FIXED_NOW.toISOString();

    await ctx.db.insert(users).values(
      [BRAND_ADMIN, OTHER_BRAND_ADMIN, CREATOR].map((u) => ({
        id: u.id,
        name: u.name,
        email: `${u.id}@dealforge.dev`,
        passwordHash: "hash",
        role: u.role,
        createdAt: now,
        updatedAt: now,
      }))
    );
  });

  afterEach(() => {
    ctx.close();
  });

  it("enforces authentication and Brand Admin RBAC across all 3 entry points", async () => {
    const mod = createCampaignModule({ db: ctx.db, now: () => FIXED_NOW });

    expect(await mod.listCampaigns(null)).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
    expect(
      await mod.createCampaign(null, VALID_CAMPAIGN_INPUT)
    ).toMatchObject({ ok: false, code: "UNAUTHORIZED" });
    expect(
      await mod.updateCampaign(null, "cmp_x", { title: "New Title" })
    ).toMatchObject({ ok: false, code: "UNAUTHORIZED" });

    // Any authenticated role can list campaigns
    expect(await mod.listCampaigns(CREATOR)).toEqual({
      ok: true,
      data: { campaigns: [] },
    });

    // Non-Brand-Admin cannot create or update campaigns
    expect(
      await mod.createCampaign(CREATOR, VALID_CAMPAIGN_INPUT)
    ).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(
      await mod.updateCampaign(CREATOR, "cmp_x", { title: "New Title" })
    ).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });

  it("creates open campaigns newest-first and rejects impossible calendar dates or reversed date windows", async () => {
    let clock = new Date("2026-07-01T08:00:00.000Z");
    const mod = createCampaignModule({ db: ctx.db, now: () => clock });

    const impossibleDate = await mod.createCampaign(BRAND_ADMIN, {
      ...VALID_CAMPAIGN_INPUT,
      startDate: "2026-02-31",
    });
    expect(impossibleDate.ok).toBe(false);
    if (!impossibleDate.ok) {
      expect(impossibleDate.code).toBe("VALIDATION_ERROR");
      expect(impossibleDate.details?.startDate).toBeDefined();
    }

    const reversedDates = await mod.createCampaign(BRAND_ADMIN, {
      ...VALID_CAMPAIGN_INPUT,
      startDate: "2026-09-01",
      endDate: "2026-08-01",
    });
    expect(reversedDates).toMatchObject({
      ok: false,
      code: "VALIDATION_ERROR",
    });

    const first = await mod.createCampaign(BRAND_ADMIN, VALID_CAMPAIGN_INPUT);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.campaign).toMatchObject({
      brandAdminId: BRAND_ADMIN.id,
      brandName: "NovaGear",
      spentBudget: 0,
      status: "open",
      createdAt: "2026-07-01T08:00:00.000Z",
    });

    clock = new Date("2026-07-02T08:00:00.000Z");
    const second = await mod.createCampaign(BRAND_ADMIN, {
      ...VALID_CAMPAIGN_INPUT,
      title: "Q4 Audio Series Launch",
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    const listed = await mod.listCampaigns(CREATOR);
    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    expect(listed.data.campaigns.map((c) => c.id)).toEqual([
      second.data.campaign.id,
      first.data.campaign.id,
    ]);
  });

  it("enforces strict Campaign Ownership (existing.brandAdminId === actor.id), non-empty PATCH, and merged date order", async () => {
    const mod = createCampaignModule({ db: ctx.db, now: () => FIXED_NOW });

    expect(
      await mod.updateCampaign(BRAND_ADMIN, "cmp_missing", { title: "Updated" })
    ).toMatchObject({ ok: false, code: "NOT_FOUND" });

    const created = await mod.createCampaign(BRAND_ADMIN, VALID_CAMPAIGN_INPUT);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const cmpId = created.data.campaign.id;

    // A second Brand Admin cannot edit another Brand Admin's campaign
    const otherBrandEdit = await mod.updateCampaign(OTHER_BRAND_ADMIN, cmpId, {
      title: "Unauthorized Takeover",
    });
    expect(otherBrandEdit).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Empty PATCH body is rejected
    const emptyPatch = await mod.updateCampaign(BRAND_ADMIN, cmpId, {});
    expect(emptyPatch.ok).toBe(false);
    if (!emptyPatch.ok) {
      expect(emptyPatch.code).toBe("VALIDATION_ERROR");
      expect(emptyPatch.message).toMatch(/At least one field/i);
    }

    // Moving startDate past existing endDate (2026-08-31) fails merged date validation
    const invalidMergedDates = await mod.updateCampaign(BRAND_ADMIN, cmpId, {
      startDate: "2026-09-05",
    });
    expect(invalidMergedDates).toMatchObject({
      ok: false,
      code: "VALIDATION_ERROR",
    });
  });

  it("enforces budget floor while remaining compatible with Soft Budget Overrun and Archived Campaign Lock", async () => {
    const mod = createCampaignModule({ db: ctx.db, now: () => FIXED_NOW });

    const created = await mod.createCampaign(BRAND_ADMIN, {
      ...VALID_CAMPAIGN_INPUT,
      totalBudget: 20_000_000,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const cmpId = created.data.campaign.id;

    // Simulate committed spend of 15M (within 20M budget)
    await ctx.db
      .update(campaigns)
      .set({ spentBudget: 15_000_000 })
      .where(eq(campaigns.id, cmpId));

    // Reducing totalBudget below 15M spent is rejected
    const belowSpent = await mod.updateCampaign(BRAND_ADMIN, cmpId, {
      totalBudget: 12_000_000,
    });
    expect(belowSpent).toMatchObject({ ok: false, code: "CONFLICT" });

    // Simulate Soft Budget Overrun: spentBudget (25M) > totalBudget (20M)
    await ctx.db
      .update(campaigns)
      .set({ spentBudget: 25_000_000 })
      .where(eq(campaigns.id, cmpId));

    // Editing metadata while keeping totalBudget unchanged (20M) succeeds — no overrun deadlock
    const editWhileOverrun = await mod.updateCampaign(BRAND_ADMIN, cmpId, {
      title: "Q3 Wireless Mouse Launch (Extended)",
      totalBudget: 20_000_000,
    });
    expect(editWhileOverrun.ok).toBe(true);

    // Raising totalBudget from 20M -> 22M (still under 25M spent) succeeds
    const partialTopUp = await mod.updateCampaign(BRAND_ADMIN, cmpId, {
      totalBudget: 22_000_000,
    });
    expect(partialTopUp.ok).toBe(true);
    if (!partialTopUp.ok) return;
    expect(partialTopUp.data.campaign.totalBudget).toBe(22_000_000);

    // Lowering totalBudget further (22M -> 19M) while overrun is rejected
    const lowerWhileOverrun = await mod.updateCampaign(BRAND_ADMIN, cmpId, {
      totalBudget: 19_000_000,
    });
    expect(lowerWhileOverrun).toMatchObject({ ok: false, code: "CONFLICT" });

    // Toggle open -> closed -> open -> archived
    const closed = await mod.updateCampaign(BRAND_ADMIN, cmpId, {
      status: "closed",
    });
    expect(closed.ok && closed.data.campaign.status).toBe("closed");

    const reopened = await mod.updateCampaign(BRAND_ADMIN, cmpId, {
      status: "open",
    });
    expect(reopened.ok && reopened.data.campaign.status).toBe("open");

    const archived = await mod.updateCampaign(BRAND_ADMIN, cmpId, {
      status: "archived",
    });
    expect(archived.ok && archived.data.campaign.status).toBe("archived");

    // Archived Campaign Lock: both reopening and field edits are rejected with CONFLICT
    expect(
      await mod.updateCampaign(BRAND_ADMIN, cmpId, { status: "open" })
    ).toMatchObject({ ok: false, code: "CONFLICT" });
    expect(
      await mod.updateCampaign(BRAND_ADMIN, cmpId, { title: "Should Fail" })
    ).toMatchObject({ ok: false, code: "CONFLICT" });
  });
});
