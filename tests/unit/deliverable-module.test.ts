import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDeliverableModule } from "@/modules/deliverables";
import { activityLogs, deals, payouts } from "@/server/db/schema";
import {
  seedCampaign,
  seedDeal,
  seedUsers,
  TEST_ACTORS,
} from "../helpers/fixtures";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const FIXED_NOW = new Date("2026-06-20T12:00:00.000Z");

const CREATOR = TEST_ACTORS.creator;
const OTHER_CREATOR = TEST_ACTORS.otherCreator;
const MANAGER = TEST_ACTORS.manager;
const BRAND_ADMIN = TEST_ACTORS.brandAdmin;

describe("Deliverable module (in-memory SQLite)", () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = await createTestDb();
    const now = FIXED_NOW.toISOString();

    await seedUsers(ctx.db, [CREATOR, OTHER_CREATOR, MANAGER, BRAND_ADMIN], {
      now,
    });
    await seedCampaign(ctx.db, {
      id: "cmp_1",
      brandAdminId: BRAND_ADMIN.id,
      title: "Q2 Launch",
      brief: "Dedicated video + shorts cutdown.",
      totalBudget: 25_000_000,
      spentBudget: 10_000_000,
      createdAt: now,
    });
    await seedDeal(ctx.db, {
      id: "deal_active",
      code: "DF-2026-001",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      title: "Active Keyboard Sponsorship",
      pitchSummary: "Full review plus YouTube Shorts.",
      agreedAmount: 10_000_000,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    await seedDeal(ctx.db, {
      id: "deal_draft",
      code: "DF-2026-002",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      title: "Private Draft Deal",
      pitchSummary: "",
      agreedAmount: 0,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });
  });

  afterEach(() => {
    ctx.close();
  });

  it("rejects unauthenticated actors across all 6 entry points", async () => {
    const mod = createDeliverableModule({ db: ctx.db, now: () => FIXED_NOW });

    expect(await mod.createDeliverable(null, "deal_active", {})).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
    expect(await mod.updateDeliverable(null, "del_1", {})).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
    expect(await mod.submitDeliverableUrl(null, "del_1", {})).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
    expect(await mod.reviewDeliverable(null, "del_1", {})).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
    expect(await mod.addRevisionNote(null, "del_1", {})).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
    expect(await mod.toggleRevisionNote(null, "note_1", {})).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
  });

  it("enforces Draft Privacy, role guards, and Creator ownership", async () => {
    const mod = createDeliverableModule({ db: ctx.db, now: () => FIXED_NOW });

    // Draft privacy: reviewer cannot see draft deal when creating deliverable
    const onDraft = await mod.createDeliverable(MANAGER, "deal_draft", {
      type: "youtube_video",
      title: "Hidden",
      dueDate: "2026-07-01",
    });
    expect(onDraft).toMatchObject({ ok: false, code: "NOT_FOUND" });

    // Creator cannot create deliverables
    const creatorCreate = await mod.createDeliverable(CREATOR, "deal_active", {
      type: "youtube_video",
      title: "Not allowed",
      dueDate: "2026-07-01",
    });
    expect(creatorCreate).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Create valid deliverable as Manager
    const created = await mod.createDeliverable(MANAGER, "deal_active", {
      type: "youtube_video",
      title: "Dedicated Keyboard Review",
      dueDate: "2026-07-01",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const delId = created.data.deliverable.id;

    // Non-owner creator cannot submit URLs
    const wrongOwner = await mod.submitDeliverableUrl(OTHER_CREATOR, delId, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/v1",
    });
    expect(wrongOwner).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Reviewer cannot submit URLs
    const managerSubmit = await mod.submitDeliverableUrl(MANAGER, delId, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/v1",
    });
    expect(managerSubmit).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });

  it("enforces the Unresolved Note Gate before resubmission and blocks non-owner note toggles", async () => {
    const mod = createDeliverableModule({ db: ctx.db, now: () => FIXED_NOW });

    const created = await mod.createDeliverable(MANAGER, "deal_active", {
      type: "youtube_video",
      title: "Main Review Video",
      dueDate: "2026-07-01",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const delId = created.data.deliverable.id;

    // Edit metadata while pending
    const edited = await mod.updateDeliverable(BRAND_ADMIN, delId, {
      title: "Main Review Video (4K)",
    });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    expect(edited.data.deliverable.title).toBe("Main Review Video (4K)");

    // Submit draft -> request revision (creates note 1) + add standalone note 2
    const submitted = await mod.submitDeliverableUrl(CREATOR, delId, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/v1",
    });
    expect(submitted.ok).toBe(true);

    const rev = await mod.reviewDeliverable(MANAGER, delId, {
      action: "request_revision",
      timestampRef: "01:15",
      comment: "Clarify the 2-year warranty terms.",
    });
    expect(rev.ok).toBe(true);
    if (!rev.ok || !rev.data.note) return;
    const note1Id = rev.data.note.id;

    const note2 = await mod.addRevisionNote(BRAND_ADMIN, delId, {
      timestampRef: "03:40",
      comment: "Add pinned discount code callout.",
    });
    expect(note2.ok).toBe(true);
    if (!note2.ok) return;
    const note2Id = note2.data.note.id;

    // Non-owner creator cannot toggle revision note
    const badToggle = await mod.toggleRevisionNote(OTHER_CREATOR, note1Id, {
      isResolved: true,
    });
    expect(badToggle).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Resubmit blocked while 2 notes are open
    const blockedTwo = await mod.submitDeliverableUrl(CREATOR, delId, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/v2",
    });
    expect(blockedTwo).toMatchObject({ ok: false, code: "CONFLICT" });
    if (!blockedTwo.ok) {
      expect(blockedTwo.message).toContain("2 open revision note(s)");
    }

    // Resolve note 1 -> still blocked by note 2
    await mod.toggleRevisionNote(CREATOR, note1Id, { isResolved: true });
    const blockedOne = await mod.submitDeliverableUrl(CREATOR, delId, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/v2",
    });
    expect(blockedOne).toMatchObject({ ok: false, code: "CONFLICT" });
    if (!blockedOne.ok) {
      expect(blockedOne.message).toContain("1 open revision note(s)");
    }

    // Resolve note 2 -> resubmit succeeds
    await mod.toggleRevisionNote(CREATOR, note2Id, { isResolved: true });
    const resubmitted = await mod.submitDeliverableUrl(CREATOR, delId, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/v2",
    });
    expect(resubmitted.ok).toBe(true);
    if (!resubmitted.ok) return;
    expect(resubmitted.data.deliverable.status).toBe("in_review");
    expect(resubmitted.data.deliverable.draftUrl).toBe(
      "https://drive.google.com/file/v2"
    );
  });

  it("cascades to ready_for_finance + queues PPh 2.5% Payout only when all Deliverables are live_verified, and locks Revision Notes afterward", async () => {
    const mod = createDeliverableModule({ db: ctx.db, now: () => FIXED_NOW });

    // Create 2 deliverables on deal_active
    const d1Res = await mod.createDeliverable(MANAGER, "deal_active", {
      type: "youtube_video",
      title: "Main YouTube Review",
      dueDate: "2026-07-01",
    });
    const d2Res = await mod.createDeliverable(MANAGER, "deal_active", {
      type: "reels",
      title: "IG Reels Cutdown",
      dueDate: "2026-07-03",
    });
    expect(d1Res.ok && d2Res.ok).toBe(true);
    if (!d1Res.ok || !d2Res.ok) return;
    const d1Id = d1Res.data.deliverable.id;
    const d2Id = d2Res.data.deliverable.id;

    // Deliverable 1: draft -> add note -> approve -> live -> verify_live
    await mod.submitDeliverableUrl(CREATOR, d1Id, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/d1-draft",
    });
    const noteRes = await mod.addRevisionNote(MANAGER, d1Id, {
      timestampRef: "00:30",
      comment: "Great intro pacing, approved as-is.",
    });
    expect(noteRes.ok).toBe(true);
    if (!noteRes.ok) return;
    const noteId = noteRes.data.note.id;

    // Cannot submit live URL before approval
    const prematureLive = await mod.submitDeliverableUrl(CREATOR, d1Id, {
      kind: "live",
      liveUrl: "https://youtube.com/watch?v=d1",
    });
    expect(prematureLive).toMatchObject({ ok: false, code: "CONFLICT" });

    await mod.reviewDeliverable(MANAGER, d1Id, { action: "approve" });

    // Cannot verify_live before liveUrl is submitted
    const verifyWithoutLive = await mod.reviewDeliverable(MANAGER, d1Id, {
      action: "verify_live",
    });
    expect(verifyWithoutLive).toMatchObject({ ok: false, code: "CONFLICT" });

    await mod.submitDeliverableUrl(CREATOR, d1Id, {
      kind: "live",
      liveUrl: "https://youtube.com/watch?v=d1",
    });

    // Verify deliverable 1 -> Deal stays active because deliverable 2 is still pending
    const v1 = await mod.reviewDeliverable(MANAGER, d1Id, {
      action: "verify_live",
    });
    expect(v1.ok).toBe(true);
    if (!v1.ok) return;
    expect(v1.data.dealAdvancedToFinance).toBe(false);
    expect(v1.data.payout).toBeNull();

    // Verified deliverable cannot be edited
    const editVerified = await mod.updateDeliverable(MANAGER, d1Id, {
      title: "Cannot Change",
    });
    expect(editVerified).toMatchObject({ ok: false, code: "CONFLICT" });

    // Deliverable 2: draft -> approve -> live -> verify_live -> triggers cascade
    await mod.submitDeliverableUrl(CREATOR, d2Id, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/d2-draft",
    });
    await mod.reviewDeliverable(BRAND_ADMIN, d2Id, { action: "approve" });
    await mod.submitDeliverableUrl(CREATOR, d2Id, {
      kind: "live",
      liveUrl: "https://instagram.com/reel/d2",
    });

    const v2 = await mod.reviewDeliverable(BRAND_ADMIN, d2Id, {
      action: "verify_live",
    });
    expect(v2.ok).toBe(true);
    if (!v2.ok) return;
    expect(v2.data.dealAdvancedToFinance).toBe(true);
    expect(v2.data.payout).toMatchObject({
      grossAmount: 10_000_000,
      taxAmount: 250_000,
      netAmount: 9_750_000,
      status: "pending",
    });

    // Confirm Deal is now ready_for_finance and 1 Payout row exists
    const [dealRow] = await ctx.db
      .select()
      .from(deals)
      .where(eq(deals.id, "deal_active"));
    expect(dealRow.status).toBe("ready_for_finance");

    const payoutRows = await ctx.db
      .select()
      .from(payouts)
      .where(eq(payouts.dealId, "deal_active"));
    expect(payoutRows).toHaveLength(1);

    // Active-Deal Deliverable Lock: toggling a Revision Note after Deal leaves active is blocked
    const lateToggle = await mod.toggleRevisionNote(CREATOR, noteId, {
      isResolved: true,
    });
    expect(lateToggle).toMatchObject({ ok: false, code: "CONFLICT" });

    // Verify DEAL_READY_FOR_FINANCE audit log written
    const logs = await ctx.db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.dealId, "deal_active"));
    expect(logs.map((l) => l.action)).toContain("DEAL_READY_FOR_FINANCE");
  });

  it("rejects empty updateDeliverable payloads, locks note toggles after approval, includes validation details, and returns existing payout on idempotent verify_live", async () => {
    const mod = createDeliverableModule({ db: ctx.db, now: () => FIXED_NOW });

    const created = await mod.createDeliverable(MANAGER, "deal_active", {
      type: "youtube_video",
      title: "Solo Review Video",
      dueDate: "2026-07-05",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const delId = created.data.deliverable.id;

    // Empty update payload is rejected with informative message
    const emptyUpdate = await mod.updateDeliverable(MANAGER, delId, {});
    expect(emptyUpdate.ok).toBe(false);
    if (!emptyUpdate.ok) {
      expect(emptyUpdate.code).toBe("VALIDATION_ERROR");
      expect(emptyUpdate.message).toMatch(/At least one field/i);
    }

    // Submit draft -> request revision -> validate details on bad toggle payload
    await mod.submitDeliverableUrl(CREATOR, delId, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/solo-v1",
    });
    const rev = await mod.reviewDeliverable(MANAGER, delId, {
      action: "request_revision",
      timestampRef: "00:45",
      comment: "Boost voiceover volume slightly.",
    });
    expect(rev.ok).toBe(true);
    if (!rev.ok || !rev.data.note) return;
    const noteId = rev.data.note.id;

    const invalidToggle = await mod.toggleRevisionNote(CREATOR, noteId, {
      isResolved: "yes",
    });
    expect(invalidToggle.ok).toBe(false);
    if (!invalidToggle.ok) {
      expect(invalidToggle.code).toBe("VALIDATION_ERROR");
      expect(invalidToggle.details?.isResolved).toBeDefined();
    }

    // Resolve then reopen works while revision_requested
    const resolved = await mod.toggleRevisionNote(CREATOR, noteId, {
      isResolved: true,
    });
    expect(resolved.ok).toBe(true);
    const reopened = await mod.toggleRevisionNote(MANAGER, noteId, {
      isResolved: false,
    });
    expect(reopened.ok).toBe(true);

    // Resolve again, resubmit, and approve -> toggling note on approved deliverable is blocked even while Deal is active
    await mod.toggleRevisionNote(CREATOR, noteId, { isResolved: true });
    await mod.submitDeliverableUrl(CREATOR, delId, {
      kind: "draft",
      draftUrl: "https://drive.google.com/file/solo-v2",
    });
    await mod.reviewDeliverable(MANAGER, delId, { action: "approve" });

    const toggleAfterApprove = await mod.toggleRevisionNote(CREATOR, noteId, {
      isResolved: false,
    });
    expect(toggleAfterApprove).toMatchObject({ ok: false, code: "CONFLICT" });

    // Pre-seed an existing payout row to test idempotent verify_live cascade return value & log
    const existingPayoutId = "pay_preexisting";
    await ctx.db.insert(payouts).values({
      id: existingPayoutId,
      dealId: "deal_active",
      financeId: null,
      grossAmount: 10_000_000,
      taxAmount: 250_000,
      netAmount: 9_750_000,
      proofUrl: null,
      status: "pending",
      paidAt: null,
      createdAt: FIXED_NOW.toISOString(),
    });

    await mod.submitDeliverableUrl(CREATOR, delId, {
      kind: "live",
      liveUrl: "https://youtube.com/watch?v=solo-live",
    });

    const verified = await mod.reviewDeliverable(MANAGER, delId, {
      action: "verify_live",
    });
    expect(verified.ok).toBe(true);
    if (!verified.ok) return;
    expect(verified.data.dealAdvancedToFinance).toBe(true);
    expect(verified.data.payout?.id).toBe(existingPayoutId);

    const logs = await ctx.db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.dealId, "deal_active"));
    const readyLog = logs.find((l) => l.action === "DEAL_READY_FOR_FINANCE");
    expect(JSON.parse(readyLog?.payloadJson ?? "{}")).toMatchObject({
      payoutId: existingPayoutId,
    });
  });

  it("validates calendar due dates, http/https draft URLs, HH:MM:SS timestamps, comment lengths, and note state guards", async () => {
    const mod = createDeliverableModule({ db: ctx.db, now: () => FIXED_NOW });

    // Invalid date formats and impossible calendar dates rejected
    expect(
      await mod.createDeliverable(MANAGER, "deal_active", {
        type: "youtube_video",
        title: "Bad Date Deliverable",
        dueDate: "31-12-2026",
      })
    ).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });
    expect(
      await mod.createDeliverable(MANAGER, "deal_active", {
        type: "youtube_video",
        title: "Impossible Date Deliverable",
        dueDate: "2026-02-31",
      })
    ).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });

    const created = await mod.createDeliverable(MANAGER, "deal_active", {
      type: "youtube_video",
      title: "Validation Edge Deliverable",
      dueDate: "2026-07-10",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const delId = created.data.deliverable.id;

    // Adding a revision note while pending is blocked
    expect(
      await mod.addRevisionNote(MANAGER, delId, {
        timestampRef: "00:10",
        comment: "Cannot comment before draft exists.",
      })
    ).toMatchObject({ ok: false, code: "CONFLICT" });

    // Unsafe URL schemes rejected; http:// accepted
    for (const badUrl of [
      "javascript:alert(1)",
      "data:text/html,<h1>x</h1>",
      "not-a-url",
    ]) {
      expect(
        await mod.submitDeliverableUrl(CREATOR, delId, {
          kind: "draft",
          draftUrl: badUrl,
        })
      ).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });
    }
    expect(
      await mod.submitDeliverableUrl(CREATOR, delId, {
        kind: "draft",
        draftUrl: "http://example.com/draft.mp4",
      })
    ).toMatchObject({ ok: true });

    // Invalid timestamps and short comments rejected; HH:MM:SS accepted
    expect(
      await mod.reviewDeliverable(MANAGER, delId, {
        action: "request_revision",
        timestampRef: "1m15s",
        comment: "Valid length comment here.",
      })
    ).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });
    expect(
      await mod.reviewDeliverable(MANAGER, delId, {
        action: "request_revision",
        timestampRef: "01:15",
        comment: "Fix",
      })
    ).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });
    expect(
      await mod.reviewDeliverable(MANAGER, delId, {
        action: "request_revision",
        timestampRef: "1:02:45",
        comment: "Please tighten the outro callout.",
      })
    ).toMatchObject({ ok: true });
  });
});
