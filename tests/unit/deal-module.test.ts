import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDealModule } from "@/modules/deals";
import {
  activityLogs,
  campaigns,
  creatorProfiles,
  deals,
  documents,
} from "@/server/db/schema";
import {
  seedCampaign,
  seedCreatorProfile,
  seedUsers,
  TEST_ACTORS,
} from "../helpers/fixtures";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const FIXED_NOW = new Date("2026-06-15T10:00:00.000Z");

const CREATOR = TEST_ACTORS.creator;
const OTHER_CREATOR = TEST_ACTORS.otherCreator;
const MANAGER = TEST_ACTORS.manager;
const BRAND_ADMIN = TEST_ACTORS.brandAdmin;

describe("Deal module (in-memory SQLite)", () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = await createTestDb();
    const now = FIXED_NOW.toISOString();

    await seedUsers(ctx.db, [CREATOR, OTHER_CREATOR, MANAGER, BRAND_ADMIN], {
      now,
    });
    await seedCreatorProfile(ctx.db, { id: "prof_1", userId: CREATOR.id });
    await seedCampaign(ctx.db, {
      id: "cmp_open",
      brandAdminId: BRAND_ADMIN.id,
      totalBudget: 10_000_000,
      spentBudget: 8_000_000,
      status: "open",
      createdAt: now,
    });
    await seedCampaign(ctx.db, {
      id: "cmp_closed",
      brandAdminId: BRAND_ADMIN.id,
      title: "Q1 Archived Campaign",
      brief: "Closed campaign.",
      totalBudget: 5_000_000,
      spentBudget: 5_000_000,
      status: "closed",
      startDate: "2026-01-01",
      endDate: "2026-02-01",
      createdAt: now,
    });
  });

  afterEach(() => {
    ctx.close();
  });

  it("rejects unauthenticated actors across all entry points", async () => {
    const dealModule = createDealModule({ db: ctx.db, now: () => FIXED_NOW });

    const createRes = await dealModule.createPitch(null, {});
    const reviseRes = await dealModule.revisePitch(null, "deal_x", {});
    const reviewRes = await dealModule.reviewDeal(null, "deal_x", {});

    expect(createRes).toMatchObject({ ok: false, code: "UNAUTHORIZED" });
    expect(reviseRes).toMatchObject({ ok: false, code: "UNAUTHORIZED" });
    expect(reviewRes).toMatchObject({ ok: false, code: "UNAUTHORIZED" });
  });

  it("creates a draft Pitch without a Media Kit Snapshot and keeps it hidden from reviewers (Draft Privacy)", async () => {
    const dealModule = createDealModule({ db: ctx.db, now: () => FIXED_NOW });

    const created = await dealModule.createPitch(CREATOR, {
      mode: "draft",
      campaignId: "cmp_open",
      title: "WIP Keyboard Concept",
      pitchSummary: "",
      agreedAmount: 0,
    });

    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.data.deal.status).toBe("draft");
    expect(created.data.deal.code).toBe("DF-2026-001");
    expect(created.data.deal.mediaKitSnapshotJson).toBe("{}");

    // Draft privacy: Brand Admin and Campaign Manager receive NOT_FOUND
    const brandReview = await dealModule.reviewDeal(
      BRAND_ADMIN,
      created.data.deal.id,
      { decision: "active" }
    );
    const managerReview = await dealModule.reviewDeal(
      MANAGER,
      created.data.deal.id,
      { decision: "rejected" }
    );
    expect(brandReview).toMatchObject({ ok: false, code: "NOT_FOUND" });
    expect(managerReview).toMatchObject({ ok: false, code: "NOT_FOUND" });

    // Non-owner creator cannot edit another creator's draft
    const otherEdit = await dealModule.revisePitch(
      OTHER_CREATOR,
      created.data.deal.id,
      { mode: "draft", title: "Hijack", pitchSummary: "", agreedAmount: 0 }
    );
    expect(otherEdit).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });

  it("blocks non-creators, closed campaigns, and invalid payloads on createPitch", async () => {
    const dealModule = createDealModule({ db: ctx.db, now: () => FIXED_NOW });

    const wrongRole = await dealModule.createPitch(BRAND_ADMIN, {
      mode: "draft",
      campaignId: "cmp_open",
      title: "Invalid",
    });
    expect(wrongRole).toMatchObject({ ok: false, code: "FORBIDDEN" });

    const badPayload = await dealModule.createPitch(CREATOR, {
      mode: "submitted",
      campaignId: "cmp_open",
      title: "Short",
      pitchSummary: "Too short",
      agreedAmount: 50_000,
    });
    expect(badPayload.ok).toBe(false);
    if (!badPayload.ok) {
      expect(badPayload.code).toBe("VALIDATION_ERROR");
      expect(badPayload.details).toBeDefined();
    }

    const closedCampaign = await dealModule.createPitch(CREATOR, {
      mode: "draft",
      campaignId: "cmp_closed",
      title: "Closed Campaign Pitch",
    });
    expect(closedCampaign).toMatchObject({ ok: false, code: "CONFLICT" });
  });

  it("walks the full Pitch -> Return -> Partial Save -> Resubmit -> Deal Lock lifecycle with soft budget overrun and MoU issuance", async () => {
    let currentTime = new Date("2026-06-15T10:00:00.000Z");
    const dealModule = createDealModule({
      db: ctx.db,
      now: () => currentTime,
    });

    // 1. Submit Pitch with Media Kit Snapshot
    const submitted = await dealModule.createPitch(CREATOR, {
      mode: "submitted",
      campaignId: "cmp_open",
      title: "Kinetix Pro Mechanical Keyboard Review",
      pitchSummary:
        "Full 12-minute YouTube review with acoustic test, latency benchmarks, and pinned link.",
      agreedAmount: 3_500_000,
    });
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;

    const dealId = submitted.data.deal.id;
    const initialSnapshot = JSON.parse(submitted.data.deal.mediaKitSnapshotJson);
    expect(initialSnapshot).toMatchObject({
      youtubeHandle: "@rakatech",
      subscriberCount: 250_000,
      capturedAt: "2026-06-15T10:00:00.000Z",
    });

    // 2. Campaign Manager cannot lock a Deal (Brand Admin only)
    const managerLockAttempt = await dealModule.reviewDeal(MANAGER, dealId, {
      decision: "active",
    });
    expect(managerLockAttempt).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // 3. Campaign Manager returns Pitch for revision
    currentTime = new Date("2026-06-16T09:00:00.000Z");
    const returned = await dealModule.reviewDeal(MANAGER, dealId, {
      decision: "returned",
      returnReason: "Please include a dedicated Shorts cutdown in the proposal.",
    });
    expect(returned.ok).toBe(true);
    if (!returned.ok) return;
    expect(returned.data.deal.status).toBe("returned");
    expect(returned.data.document).toBeNull();
    expect(returned.data.deal.returnReason).toContain("Shorts cutdown");

    // 4. Creator saves partial edit without resubmitting -> keeps 'returned' status & returnReason
    currentTime = new Date("2026-06-16T12:00:00.000Z");
    const partialEdit = await dealModule.revisePitch(CREATOR, dealId, {
      mode: "draft",
      title: "Kinetix Pro Review + YouTube Shorts Cutdown",
      pitchSummary: "Drafting updated scope...",
      agreedAmount: 4_000_000,
    });
    expect(partialEdit.ok).toBe(true);
    if (!partialEdit.ok) return;
    expect(partialEdit.data.deal.status).toBe("returned");
    expect(partialEdit.data.deal.returnReason).toContain("Shorts cutdown");
    expect(JSON.parse(partialEdit.data.deal.mediaKitSnapshotJson).capturedAt).toBe(
      "2026-06-15T10:00:00.000Z"
    );

    // 5. Creator resubmits -> clears returnReason & refreshes Media Kit Snapshot
    currentTime = new Date("2026-06-17T08:30:00.000Z");
    await ctx.db
      .update(creatorProfiles)
      .set({ subscriberCount: 265_000 })
      .where(eq(creatorProfiles.userId, CREATOR.id));

    const resubmitted = await dealModule.revisePitch(CREATOR, dealId, {
      mode: "submitted",
      title: "Kinetix Pro Review + YouTube Shorts Cutdown",
      pitchSummary:
        "Full 12-minute YouTube review plus a 45-second YouTube Shorts cutdown with pinned link.",
      agreedAmount: 4_000_000,
    });
    expect(resubmitted.ok).toBe(true);
    if (!resubmitted.ok) return;
    expect(resubmitted.data.deal.status).toBe("submitted");
    expect(resubmitted.data.deal.returnReason).toBeNull();
    expect(JSON.parse(resubmitted.data.deal.mediaKitSnapshotJson)).toMatchObject({
      subscriberCount: 265_000,
      capturedAt: "2026-06-17T08:30:00.000Z",
    });

    // Cannot revise once submitted
    const editWhileSubmitted = await dealModule.revisePitch(CREATOR, dealId, {
      mode: "draft",
      title: "Should fail",
    });
    expect(editWhileSubmitted).toMatchObject({ ok: false, code: "CONFLICT" });

    // 6. Brand Admin locks Deal with negotiated amount causing soft budget overrun
    // Campaign spentBudget starts at 8,000,000 (totalBudget 10,000,000) + 3,800,000 = 11,800,000
    currentTime = new Date("2026-06-18T14:00:00.000Z");
    const locked = await dealModule.reviewDeal(BRAND_ADMIN, dealId, {
      decision: "active",
      agreedAmount: 3_800_000,
    });
    expect(locked.ok).toBe(true);
    if (!locked.ok) return;

    expect(locked.data.deal.status).toBe("active");
    expect(locked.data.deal.agreedAmount).toBe(3_800_000);
    expect(locked.data.document).not.toBeNull();
    expect(locked.data.document?.docType).toBe("mou");
    expect(locked.data.document?.docNumber).toBe("MOU/DF/2026/06/0001");
    expect(locked.data.document?.verifyHash).toMatch(/^df-mou-[0-9a-f]{8}$/);

    // Verify campaign spentBudget incremented (soft overrun allowed)
    const [campaignRow] = await ctx.db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, "cmp_open"));
    expect(campaignRow.spentBudget).toBe(11_800_000);

    // Verify MoU persisted in documents table
    const docs = await ctx.db
      .select()
      .from(documents)
      .where(eq(documents.dealId, dealId));
    expect(docs).toHaveLength(1);
    expect(JSON.parse(docs[0].metadataJson)).toMatchObject({
      signedByBrand: BRAND_ADMIN.name,
      agreedAmount: 3_800_000,
      dealCode: "DF-2026-001",
    });

    // Verify full atomic audit trail
    const logs = await ctx.db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.dealId, dealId));
    expect(logs.map((l) => l.action)).toEqual([
      "PITCH_SUBMITTED",
      "PITCH_RETURNED",
      "PITCH_UPDATED",
      "PITCH_RESUBMITTED",
      "DEAL_LOCKED_MOU_ISSUED",
    ]);
  });

  it("blocks submitting drafts to closed campaigns and resubmitting to archived campaigns", async () => {
    const dealModule = createDealModule({ db: ctx.db, now: () => FIXED_NOW });

    // Create a draft while campaign is open
    const draft = await dealModule.createPitch(CREATOR, {
      mode: "draft",
      campaignId: "cmp_open",
      title: "Draft before close",
      pitchSummary: "",
      agreedAmount: 0,
    });
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;

    // Also create a submitted pitch and return it before close
    const submitted = await dealModule.createPitch(CREATOR, {
      mode: "submitted",
      campaignId: "cmp_open",
      title: "In-flight pitch before close",
      pitchSummary:
        "Comprehensive review with latency charts and pinned affiliate links.",
      agreedAmount: 2_500_000,
    });
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;
    await dealModule.reviewDeal(MANAGER, submitted.data.deal.id, {
      decision: "returned",
      returnReason: "Please clarify turnaround timeline.",
    });

    // Close the campaign
    await ctx.db
      .update(campaigns)
      .set({ status: "closed" })
      .where(eq(campaigns.id, "cmp_open"));

    // Submitting an unsubmitted draft to a closed campaign is blocked
    const submitDraftAfterClose = await dealModule.revisePitch(
      CREATOR,
      draft.data.deal.id,
      {
        mode: "submitted",
        title: "Trying to submit after close",
        pitchSummary:
          "Detailed review scope submitted after the campaign was already closed.",
        agreedAmount: 2_000_000,
      }
    );
    expect(submitDraftAfterClose).toMatchObject({ ok: false, code: "CONFLICT" });

    // An already-returned pitch can still be resubmitted on a closed campaign
    const resubmitReturnedOnClosed = await dealModule.revisePitch(
      CREATOR,
      submitted.data.deal.id,
      {
        mode: "submitted",
        title: "In-flight pitch updated",
        pitchSummary:
          "Comprehensive review with 7-day turnaround and latency benchmarks.",
        agreedAmount: 2_500_000,
      }
    );
    expect(resubmitReturnedOnClosed).toMatchObject({ ok: true });

    // Return again and archive the campaign -> resubmission is now blocked
    await dealModule.reviewDeal(MANAGER, submitted.data.deal.id, {
      decision: "returned",
      returnReason: "Add one more B-roll shot.",
    });
    await ctx.db
      .update(campaigns)
      .set({ status: "archived" })
      .where(eq(campaigns.id, "cmp_open"));

    const resubmitOnArchived = await dealModule.revisePitch(
      CREATOR,
      submitted.data.deal.id,
      {
        mode: "submitted",
        title: "Trying to resubmit to archived campaign",
        pitchSummary:
          "Updated proposal after campaign was archived by brand admin.",
        agreedAmount: 2_500_000,
      }
    );
    expect(resubmitOnArchived).toMatchObject({ ok: false, code: "CONFLICT" });
  });

  it("separates FORBIDDEN vs CONFLICT in reviewDeal and releases spentBudget when rejecting an active Deal", async () => {
    const dealModule = createDealModule({ db: ctx.db, now: () => FIXED_NOW });

    const submitted = await dealModule.createPitch(CREATOR, {
      mode: "submitted",
      campaignId: "cmp_open",
      title: "Keyboard Deep-Dive Sponsorship",
      pitchSummary:
        "Full teardown, switch sound test, and long-term typing impression video.",
      agreedAmount: 3_000_000,
    });
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;
    const dealId = submitted.data.deal.id;

    // Creator cannot review their own visible pitch -> FORBIDDEN
    const creatorReview = await dealModule.reviewDeal(CREATOR, dealId, {
      decision: "active",
    });
    expect(creatorReview).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Brand Admin locks deal -> spentBudget 8,000,000 -> 11,000,000
    const locked = await dealModule.reviewDeal(BRAND_ADMIN, dealId, {
      decision: "active",
    });
    expect(locked.ok).toBe(true);

    // Brand Admin locking an already active deal -> CONFLICT (invalid state transition)
    const relock = await dealModule.reviewDeal(BRAND_ADMIN, dealId, {
      decision: "active",
    });
    expect(relock).toMatchObject({ ok: false, code: "CONFLICT" });

    // Brand Admin returning an active deal -> CONFLICT (not defined in state machine)
    const returnActive = await dealModule.reviewDeal(BRAND_ADMIN, dealId, {
      decision: "returned",
      returnReason: "Cannot return an active deal.",
    });
    expect(returnActive).toMatchObject({ ok: false, code: "CONFLICT" });

    // Campaign Manager rejecting an active deal -> FORBIDDEN (Brand Admin only)
    const managerRejectActive = await dealModule.reviewDeal(MANAGER, dealId, {
      decision: "rejected",
      returnReason: "Out of scope.",
    });
    expect(managerRejectActive).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Brand Admin rejects active deal -> releases 3,000,000 back to spentBudget & logs DEAL_REJECTED
    const cancelled = await dealModule.reviewDeal(BRAND_ADMIN, dealId, {
      decision: "rejected",
      returnReason: "Product launch postponed indefinitely.",
    });
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    expect(cancelled.data.deal.status).toBe("rejected");

    const [campaignAfter] = await ctx.db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, "cmp_open"));
    expect(campaignAfter.spentBudget).toBe(8_000_000);

    const logs = await ctx.db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.dealId, dealId));
    const rejectLog = logs.at(-1);
    expect(rejectLog?.action).toBe("DEAL_REJECTED");
    expect(JSON.parse(rejectLog?.payloadJson ?? "{}")).toMatchObject({
      previousStatus: "active",
      releasedBudget: 3_000_000,
    });
  });

  it("allocates monotonic MAX + 1 deal codes without colliding after row deletions", async () => {
    const dealModule = createDealModule({ db: ctx.db, now: () => FIXED_NOW });

    const first = await dealModule.createPitch(CREATOR, {
      mode: "draft",
      campaignId: "cmp_open",
      title: "First Draft",
    });
    const second = await dealModule.createPitch(CREATOR, {
      mode: "draft",
      campaignId: "cmp_open",
      title: "Second Draft",
    });
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(first.data.deal.code).toBe("DF-2026-001");
    expect(second.data.deal.code).toBe("DF-2026-002");

    // Delete the first deal so COUNT(*) drops to 1; MAX + 1 must still allocate DF-2026-003
    await ctx.db.delete(deals).where(eq(deals.id, first.data.deal.id));

    const third = await dealModule.createPitch(CREATOR, {
      mode: "draft",
      campaignId: "cmp_open",
      title: "Third Draft",
    });
    expect(third.ok).toBe(true);
    if (!third.ok) return;
    expect(third.data.deal.code).toBe("DF-2026-003");
  });

  it("handles missing campaigns, creators without Media Kits, short return reasons, and rejecting submitted pitches", async () => {
    const dealModule = createDealModule({ db: ctx.db, now: () => FIXED_NOW });

    expect(
      await dealModule.createPitch(CREATOR, {
        mode: "draft",
        campaignId: "cmp_missing",
        title: "Unknown Campaign",
      })
    ).toMatchObject({ ok: false, code: "NOT_FOUND" });

    // OTHER_CREATOR has no creator_profiles row -> submits with empty snapshot "{}"
    const submitted = await dealModule.createPitch(OTHER_CREATOR, {
      mode: "submitted",
      campaignId: "cmp_open",
      title: "Profileless Creator Pitch",
      pitchSummary:
        "Full hands-on review featuring ergonomic tests, B-roll montage, and pinned affiliate link.",
      agreedAmount: 2_000_000,
    });
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;
    expect(submitted.data.deal.mediaKitSnapshotJson).toBe("{}");

    // Returning a pitch requires a meaningful returnReason (>= 10 chars)
    const shortReturn = await dealModule.reviewDeal(
      MANAGER,
      submitted.data.deal.id,
      { decision: "returned", returnReason: "Too high" }
    );
    expect(shortReturn).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });

    // Rejecting a submitted pitch logs PITCH_REJECTED without altering spentBudget
    const rejected = await dealModule.reviewDeal(
      MANAGER,
      submitted.data.deal.id,
      { decision: "rejected", returnReason: "Audience mismatch for Q2." }
    );
    expect(rejected.ok && rejected.data.deal.status).toBe("rejected");

    const [cmp] = await ctx.db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, "cmp_open"));
    expect(cmp.spentBudget).toBe(8_000_000);

    const logs = await ctx.db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.dealId, submitted.data.deal.id));
    expect(logs.at(-1)?.action).toBe("PITCH_REJECTED");
  });
});
