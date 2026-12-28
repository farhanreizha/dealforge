import crypto from "crypto";
import { eq, like, sql } from "drizzle-orm";
import {
  pitchSubmissionSchema,
  reviewDealSchema,
  updatePitchSchema,
} from "@/modules/deals/schemas";
import {
  canTransitionDeal,
  isDealTransitionDefined,
} from "@/modules/deals/state-machine";
import { canViewDeal } from "@/modules/deals/visibility";
import { issueDocumentInTx } from "@/modules/documents";
import {
  computeNextSequence,
  generateDealCode,
  getDealCodePrefix,
  getUniqueConstraintMessage,
} from "@/modules/documents/numbering";
import type { SessionUser } from "@/server/auth/session";
import type { DealForgeDb } from "@/server/db";
import {
  activityLogs,
  campaigns,
  creatorProfiles,
  deals,
  type documents,
} from "@/server/db/schema";

export type DealRecord = typeof deals.$inferSelect;
export type DocumentRecord = typeof documents.$inferSelect;

/**
 * Minimal caller identity required by the Deal module.
 * SessionUser is structurally assignable without conversion.
 */
export type DealActor = Pick<SessionUser, "id" | "name" | "role">;

export type DealErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT";

export interface DealError {
  ok: false;
  code: DealErrorCode;
  message: string;
  details?: Record<string, string[] | undefined>;
}

export interface DealOk<T> {
  ok: true;
  data: T;
}

export type DealResult<T> = DealOk<T> | DealError;

export type CreatePitchResult = DealResult<{ deal: DealRecord }>;
export type RevisePitchResult = DealResult<{ deal: DealRecord }>;
export type ReviewDealResult = DealResult<{
  deal: DealRecord;
  document: DocumentRecord | null;
}>;

export interface DealModuleDeps {
  db: DealForgeDb;
  /** Optional clock for deterministic timestamps and document numbering in tests. */
  now?: () => Date;
}

export interface DealModule {
  /**
   * Create a new Deal in "draft" or "submitted" status for an open Campaign.
   * Accepts raw untrusted input (validated via pitchSubmissionSchema).
   */
  createPitch(
    actor: DealActor | null,
    input: unknown
  ): Promise<CreatePitchResult>;

  /**
   * Revise a Creator's own "draft" or "returned" Pitch, optionally submitting/resubmitting it.
   * Accepts raw untrusted input (validated via updatePitchSchema).
   */
  revisePitch(
    actor: DealActor | null,
    dealId: string,
    input: unknown
  ): Promise<RevisePitchResult>;

  /**
   * Review a visible Deal ("returned", "rejected", or Deal Lock to "active" with MoU auto-issuance).
   * Accepts raw untrusted input (validated via reviewDealSchema).
   */
  reviewDeal(
    actor: DealActor | null,
    dealId: string,
    input: unknown
  ): Promise<ReviewDealResult>;
}

function fail(
  code: DealErrorCode,
  message: string,
  details?: Record<string, string[] | undefined>
): DealError {
  return details ? { ok: false, code, message, details } : { ok: false, code, message };
}

function buildMediaKitSnapshot(
  profile: typeof creatorProfiles.$inferSelect | undefined,
  capturedAt: string
): string | null {
  if (!profile) return null;
  return JSON.stringify({
    youtubeHandle: profile.youtubeHandle,
    niche: profile.niche,
    subscriberCount: profile.subscriberCount,
    avgViews: profile.avgViews,
    engagementRate: profile.engagementRate,
    capturedAt,
  });
}

export function createDealModule(deps: DealModuleDeps): DealModule {
  const { db } = deps;
  const getNow = deps.now ?? (() => new Date());

  return {
    async createPitch(actor, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "creator") {
        return fail("FORBIDDEN", "Only Creators can submit sponsorship pitches");
      }

      const parsed = pitchSubmissionSchema.safeParse(input);
      if (!parsed.success) {
        return fail(
          "VALIDATION_ERROR",
          "Validation failed",
          parsed.error.flatten().fieldErrors
        );
      }

      const nowDate = getNow();
      const nowIso = nowDate.toISOString();

      return db.transaction(async (tx) => {
        const [campaign] = await tx
          .select()
          .from(campaigns)
          .where(eq(campaigns.id, parsed.data.campaignId))
          .limit(1);

        if (!campaign) {
          return fail("NOT_FOUND", "Campaign not found");
        }
        if (campaign.status !== "open") {
          return fail("CONFLICT", "This campaign is no longer accepting pitches");
        }

        const [profile] = await tx
          .select()
          .from(creatorProfiles)
          .where(eq(creatorProfiles.userId, actor.id))
          .limit(1);

        const snapshotJson =
          parsed.data.mode === "submitted"
            ? (buildMediaKitSnapshot(profile, nowIso) ?? "{}")
            : "{}";

        const codePrefix = getDealCodePrefix(nowDate);
        const existingCodeRows = await tx
          .select({ code: deals.code })
          .from(deals)
          .where(like(deals.code, `${codePrefix}%`));
        let nextSeq = computeNextSequence(
          existingCodeRows.map((row) => row.code)
        );

        let inserted: DealRecord | undefined;
        const maxInsertAttempts = 5;
        for (let attempt = 0; attempt < maxInsertAttempts; attempt++) {
          const dealId = `deal_${crypto.randomUUID().slice(0, 8)}`;
          const code = generateDealCode(nextSeq, nowDate);
          try {
            const [row] = await tx
              .insert(deals)
              .values({
                id: dealId,
                code,
                campaignId: campaign.id,
                creatorId: actor.id,
                title: parsed.data.title,
                pitchSummary: parsed.data.pitchSummary,
                agreedAmount: parsed.data.agreedAmount,
                status: parsed.data.mode,
                returnReason: null,
                mediaKitSnapshotJson: snapshotJson,
                createdAt: nowIso,
                updatedAt: nowIso,
              })
              .returning();
            inserted = row;
            break;
          } catch (err) {
            const constraint = getUniqueConstraintMessage(err);
            if (
              constraint?.includes("deals.code") &&
              attempt + 1 < maxInsertAttempts
            ) {
              nextSeq += 1;
              continue;
            }
            throw err;
          }
        }

        if (!inserted) {
          throw new Error("Unable to allocate unique deal code");
        }

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: inserted.id,
          actorId: actor.id,
          action:
            parsed.data.mode === "submitted" ? "PITCH_SUBMITTED" : "PITCH_DRAFTED",
          summary:
            parsed.data.mode === "submitted"
              ? `Creator submitted pitch "${inserted.title}" with immutable Media Kit snapshot.`
              : `Creator saved draft pitch "${inserted.title}".`,
          payloadJson: JSON.stringify({
            agreedAmount: inserted.agreedAmount,
            status: inserted.status,
          }),
          createdAt: nowIso,
        });

        return { ok: true, data: { deal: inserted } };
      });
    },

    async revisePitch(actor, dealId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "creator") {
        return fail("FORBIDDEN", "Only the pitch creator can revise this pitch");
      }

      const nowDate = getNow();
      const nowIso = nowDate.toISOString();

      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, dealId))
          .limit(1);

        if (!existing) {
          return fail("NOT_FOUND", "Deal not found");
        }
        if (existing.creatorId !== actor.id) {
          return fail("FORBIDDEN", "You can only edit your own pitches");
        }
        if (existing.status !== "draft" && existing.status !== "returned") {
          return fail("CONFLICT", "Only draft or returned pitches can be edited");
        }

        const parsed = updatePitchSchema.safeParse(input);
        if (!parsed.success) {
          return fail(
            "VALIDATION_ERROR",
            "Validation failed",
            parsed.error.flatten().fieldErrors
          );
        }

        const targetStatus = parsed.data.mode;
        if (
          targetStatus === "submitted" &&
          !canTransitionDeal(existing.status, "submitted", actor.role)
        ) {
          return fail("CONFLICT", "Invalid status transition for this role");
        }

        if (targetStatus === "submitted") {
          const [campaign] = await tx
            .select()
            .from(campaigns)
            .where(eq(campaigns.id, existing.campaignId))
            .limit(1);

          if (!campaign) {
            return fail("NOT_FOUND", "Campaign not found");
          }
          if (existing.status === "draft" && campaign.status !== "open") {
            return fail(
              "CONFLICT",
              "This campaign is no longer accepting pitches"
            );
          }
          if (
            existing.status === "returned" &&
            campaign.status === "archived"
          ) {
            return fail(
              "CONFLICT",
              "This campaign has been archived and can no longer accept resubmissions"
            );
          }
        }

        const [profile] = await tx
          .select()
          .from(creatorProfiles)
          .where(eq(creatorProfiles.userId, actor.id))
          .limit(1);

        const snapshotJson =
          targetStatus === "submitted"
            ? (buildMediaKitSnapshot(profile, nowIso) ??
              existing.mediaKitSnapshotJson)
            : existing.mediaKitSnapshotJson;

        // Preserve 'returned' status & returnReason when saving partial edits without resubmitting
        const nextStatus =
          targetStatus === "submitted" ? "submitted" : existing.status;

        const [updated] = await tx
          .update(deals)
          .set({
            title: parsed.data.title,
            pitchSummary: parsed.data.pitchSummary,
            agreedAmount: parsed.data.agreedAmount,
            status: nextStatus,
            returnReason:
              targetStatus === "submitted" ? null : existing.returnReason,
            mediaKitSnapshotJson: snapshotJson,
            updatedAt: nowIso,
          })
          .where(eq(deals.id, existing.id))
          .returning();

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: existing.id,
          actorId: actor.id,
          action:
            targetStatus === "submitted"
              ? existing.status === "returned"
                ? "PITCH_RESUBMITTED"
                : "PITCH_SUBMITTED"
              : "PITCH_UPDATED",
          summary:
            targetStatus === "submitted"
              ? `Creator submitted revised pitch (${updated.title}) with refreshed Media Kit snapshot.`
              : "Creator updated pitch draft details.",
          payloadJson: JSON.stringify({
            previousStatus: existing.status,
            nextStatus,
            agreedAmount: updated.agreedAmount,
          }),
          createdAt: nowIso,
        });

        return { ok: true, data: { deal: updated } };
      });
    },

    async reviewDeal(actor, dealId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }

      const nowDate = getNow();
      const nowIso = nowDate.toISOString();

      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, dealId))
          .limit(1);

        if (!existing || !canViewDeal(existing, actor)) {
          return fail("NOT_FOUND", "Deal not found");
        }

        const parsed = reviewDealSchema.safeParse(input);
        if (!parsed.success) {
          return fail(
            "VALIDATION_ERROR",
            "Validation failed",
            parsed.error.flatten().fieldErrors
          );
        }

        const targetStatus = parsed.data.decision;
        const isReviewer =
          actor.role === "campaign_manager" || actor.role === "brand_admin";
        if (!isReviewer) {
          return fail(
            "FORBIDDEN",
            `Role "${actor.role}" is not authorized to review deals`
          );
        }
        if (!canTransitionDeal(existing.status, targetStatus, actor.role)) {
          if (isDealTransitionDefined(existing.status, targetStatus)) {
            return fail(
              "FORBIDDEN",
              `Role "${actor.role}" cannot transition deal from "${existing.status}" to "${targetStatus}"`
            );
          }
          return fail(
            "CONFLICT",
            `Cannot transition deal from "${existing.status}" to "${targetStatus}"`
          );
        }

        const finalAmount =
          parsed.data.decision === "active" &&
          parsed.data.agreedAmount !== undefined
            ? parsed.data.agreedAmount
            : existing.agreedAmount;

        const returnReason =
          parsed.data.decision === "returned"
            ? parsed.data.returnReason
            : parsed.data.decision === "rejected"
              ? (parsed.data.returnReason ?? null)
              : null;

        const [updatedDeal] = await tx
          .update(deals)
          .set({
            status: targetStatus,
            agreedAmount: finalAmount,
            returnReason,
            updatedAt: nowIso,
          })
          .where(eq(deals.id, existing.id))
          .returning();

        let issuedDocument: DocumentRecord | null = null;

        if (parsed.data.decision === "active") {
          // Soft budget overrun allowed: Brand Admin may lock above campaign.totalBudget
          await tx
            .update(campaigns)
            .set({
              spentBudget: sql`${campaigns.spentBudget} + ${finalAmount}`,
            })
            .where(eq(campaigns.id, existing.campaignId));

          const { document: createdDoc } = await issueDocumentInTx(tx, {
            dealId: existing.id,
            docType: "mou",
            metadata: {
              signedByBrand: actor.name,
              agreedAmount: finalAmount,
              dealCode: existing.code,
            },
            issuedAt: nowDate,
          });

          issuedDocument = createdDoc;

          await tx.insert(activityLogs).values({
            id: `log_${crypto.randomUUID().slice(0, 8)}`,
            dealId: existing.id,
            actorId: actor.id,
            action: "DEAL_LOCKED_MOU_ISSUED",
            summary: `Brand Admin locked deal and automatically issued MoU ${createdDoc.docNumber} (verify: ${createdDoc.verifyHash}).`,
            payloadJson: JSON.stringify({
              agreedAmount: finalAmount,
              docNumber: createdDoc.docNumber,
              verifyHash: createdDoc.verifyHash,
            }),
            createdAt: nowIso,
          });
        } else if (parsed.data.decision === "returned") {
          await tx.insert(activityLogs).values({
            id: `log_${crypto.randomUUID().slice(0, 8)}`,
            dealId: existing.id,
            actorId: actor.id,
            action: "PITCH_RETURNED",
            summary: `Returned pitch to creator for revision: ${parsed.data.returnReason}`,
            payloadJson: JSON.stringify({
              returnReason: parsed.data.returnReason,
            }),
            createdAt: nowIso,
          });
        } else if (parsed.data.decision === "rejected") {
          const wasActive = existing.status === "active";
          if (wasActive) {
            await tx
              .update(campaigns)
              .set({
                spentBudget: sql`MAX(0, ${campaigns.spentBudget} - ${existing.agreedAmount})`,
              })
              .where(eq(campaigns.id, existing.campaignId));
          }

          await tx.insert(activityLogs).values({
            id: `log_${crypto.randomUUID().slice(0, 8)}`,
            dealId: existing.id,
            actorId: actor.id,
            action: wasActive ? "DEAL_REJECTED" : "PITCH_REJECTED",
            summary: wasActive
              ? parsed.data.returnReason
                ? `Cancelled active deal: ${parsed.data.returnReason}`
                : "Active deal was cancelled by Brand Admin."
              : parsed.data.returnReason
                ? `Rejected pitch: ${parsed.data.returnReason}`
                : "Pitch was rejected during review.",
            payloadJson: JSON.stringify({
              previousStatus: existing.status,
              returnReason: parsed.data.returnReason ?? null,
              releasedBudget: wasActive ? existing.agreedAmount : 0,
            }),
            createdAt: nowIso,
          });
        }

        return {
          ok: true,
          data: { deal: updatedDeal, document: issuedDocument },
        };
      });
    },
  };
}
