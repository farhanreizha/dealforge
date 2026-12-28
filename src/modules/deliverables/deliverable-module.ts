import crypto from "crypto";
import { eq } from "drizzle-orm";
import {
  calculatePayout,
  canTransitionDeal,
  canTransitionDeliverable,
} from "@/modules/deals/state-machine";
import { canViewDeal } from "@/modules/deals/visibility";
import {
  createDeliverableSchema,
  createRevisionNoteSchema,
  reviewDeliverableSchema,
  shouldAdvanceDealToFinance,
  submitDeliverableUrlSchema,
  toggleRevisionNoteSchema,
  updateDeliverableSchema,
} from "@/modules/deliverables/schemas";
import type { SessionUser } from "@/server/auth/session";
import type { DealForgeDb } from "@/server/db";
import {
  activityLogs,
  deals,
  deliverables,
  payouts,
  revisionNotes,
} from "@/server/db/schema";

export type DeliverableRecord = typeof deliverables.$inferSelect;
export type RevisionNoteRecord = typeof revisionNotes.$inferSelect;
export type PayoutRecord = typeof payouts.$inferSelect;

/**
 * Minimal caller identity required by the Deliverable module.
 * SessionUser is structurally assignable without conversion.
 */
export type DeliverableActor = Pick<SessionUser, "id" | "name" | "role">;

export type DeliverableErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT";

export interface DeliverableError {
  ok: false;
  code: DeliverableErrorCode;
  message: string;
  details?: Record<string, string[] | undefined>;
}

export interface DeliverableOk<T> {
  ok: true;
  data: T;
}

export type DeliverableResult<T> = DeliverableOk<T> | DeliverableError;

export type CreateDeliverableResult = DeliverableResult<{
  deliverable: DeliverableRecord;
}>;
export type UpdateDeliverableResult = DeliverableResult<{
  deliverable: DeliverableRecord;
}>;
export type SubmitDeliverableUrlResult = DeliverableResult<{
  deliverable: DeliverableRecord;
}>;

export interface ReviewDeliverableData {
  deliverable: DeliverableRecord;
  note?: RevisionNoteRecord;
  dealAdvancedToFinance?: boolean;
  payout?: PayoutRecord | null;
}

export type ReviewDeliverableResult = DeliverableResult<ReviewDeliverableData>;

export type AddRevisionNoteResult = DeliverableResult<{
  note: RevisionNoteRecord;
}>;
export type ToggleRevisionNoteResult = DeliverableResult<{
  note: RevisionNoteRecord;
}>;

export interface DeliverableModuleDeps {
  db: DealForgeDb;
  /** Optional clock for deterministic timestamps in tests. */
  now?: () => Date;
}

export interface DeliverableModule {
  /**
   * Add a new pending Deliverable to an active Deal.
   * Roles: Campaign Manager, Brand Admin.
   */
  createDeliverable(
    actor: DeliverableActor | null,
    dealId: string,
    input: unknown
  ): Promise<CreateDeliverableResult>;

  /**
   * Edit metadata of a non-verified Deliverable on an active Deal.
   * Roles: Campaign Manager, Brand Admin.
   */
  updateDeliverable(
    actor: DeliverableActor | null,
    deliverableId: string,
    input: unknown
  ): Promise<UpdateDeliverableResult>;

  /**
   * Submit a draft URL (gated on 0 unresolved Revision Notes when resubmitting)
   * or a live proof URL (when approved).
   * Roles: assigned Deal Creator.
   */
  submitDeliverableUrl(
    actor: DeliverableActor | null,
    deliverableId: string,
    input: unknown
  ): Promise<SubmitDeliverableUrlResult>;

  /**
   * Execute a review decision ("request_revision", "approve", or "verify_live").
   * On "verify_live", atomically advances the Deal to "ready_for_finance" and
   * idempotently queues a pending Payout when all Deliverables are "live_verified".
   * Roles: Campaign Manager, Brand Admin.
   */
  reviewDeliverable(
    actor: DeliverableActor | null,
    deliverableId: string,
    input: unknown
  ): Promise<ReviewDeliverableResult>;

  /**
   * Attach a timestamped Revision Note while "in_review" or "revision_requested".
   * Roles: Campaign Manager, Brand Admin.
   */
  addRevisionNote(
    actor: DeliverableActor | null,
    deliverableId: string,
    input: unknown
  ): Promise<AddRevisionNoteResult>;

  /**
   * Resolve or reopen a Revision Note on an active Deal.
   * Roles: assigned Deal Creator, Campaign Manager, Brand Admin.
   */
  toggleRevisionNote(
    actor: DeliverableActor | null,
    noteId: string,
    input: unknown
  ): Promise<ToggleRevisionNoteResult>;
}

function fail(
  code: DeliverableErrorCode,
  message: string,
  details?: Record<string, string[] | undefined>
): DeliverableError {
  return details ? { ok: false, code, message, details } : { ok: false, code, message };
}

function isReviewerRole(role: DeliverableActor["role"]): boolean {
  return role === "campaign_manager" || role === "brand_admin";
}

export function createDeliverableModule(
  deps: DeliverableModuleDeps
): DeliverableModule {
  const { db } = deps;
  const getNow = deps.now ?? (() => new Date());

  return {
    async createDeliverable(actor, dealId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (!isReviewerRole(actor.role)) {
        return fail(
          "FORBIDDEN",
          "Only Campaign Manager or Brand Admin can add deliverables"
        );
      }

      const nowIso = getNow().toISOString();

      return db.transaction(async (tx) => {
        const [deal] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, dealId))
          .limit(1);

        if (!deal || !canViewDeal(deal, actor)) {
          return fail("NOT_FOUND", "Deal not found");
        }
        if (deal.status !== "active") {
          return fail("CONFLICT", "Deliverables can only be added to active deals");
        }

        const parsed = createDeliverableSchema.safeParse(input);
        if (!parsed.success) {
          return fail(
            "VALIDATION_ERROR",
            "Validation failed",
            parsed.error.flatten().fieldErrors
          );
        }

        const [created] = await tx
          .insert(deliverables)
          .values({
            id: `del_${crypto.randomUUID().slice(0, 8)}`,
            dealId: deal.id,
            type: parsed.data.type,
            title: parsed.data.title,
            description: parsed.data.description,
            draftUrl: null,
            liveUrl: null,
            status: "pending",
            dueDate: parsed.data.dueDate,
            updatedAt: nowIso,
          })
          .returning();

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          actorId: actor.id,
          action: "DELIVERABLE_CREATED",
          summary: `Added deliverable "${created.title}" (${created.type}, due ${created.dueDate}).`,
          payloadJson: JSON.stringify({
            deliverableId: created.id,
            type: created.type,
            dueDate: created.dueDate,
          }),
          createdAt: nowIso,
        });

        return { ok: true, data: { deliverable: created } };
      });
    },

    async updateDeliverable(actor, deliverableId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (!isReviewerRole(actor.role)) {
        return fail(
          "FORBIDDEN",
          "Only Campaign Manager or Brand Admin can edit deliverables"
        );
      }

      const nowIso = getNow().toISOString();

      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(deliverables)
          .where(eq(deliverables.id, deliverableId))
          .limit(1);

        if (!existing) {
          return fail("NOT_FOUND", "Deliverable not found");
        }

        const [deal] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, existing.dealId))
          .limit(1);

        if (!deal || deal.status !== "active") {
          return fail(
            "CONFLICT",
            "Deliverables can only be edited while the deal is active"
          );
        }
        if (existing.status === "live_verified") {
          return fail("CONFLICT", "Verified deliverables cannot be modified");
        }

        const parsed = updateDeliverableSchema.safeParse(input);
        if (!parsed.success) {
          const flattened = parsed.error.flatten();
          return fail(
            "VALIDATION_ERROR",
            flattened.formErrors[0] ?? "Validation failed",
            flattened.fieldErrors
          );
        }

        const [updated] = await tx
          .update(deliverables)
          .set({
            type: parsed.data.type ?? existing.type,
            title: parsed.data.title ?? existing.title,
            description: parsed.data.description ?? existing.description,
            dueDate: parsed.data.dueDate ?? existing.dueDate,
            updatedAt: nowIso,
          })
          .where(eq(deliverables.id, existing.id))
          .returning();

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          actorId: actor.id,
          action: "DELIVERABLE_UPDATED",
          summary: `Updated deliverable "${updated.title}" (due ${updated.dueDate}).`,
          payloadJson: JSON.stringify({ deliverableId: updated.id }),
          createdAt: nowIso,
        });

        return { ok: true, data: { deliverable: updated } };
      });
    },

    async submitDeliverableUrl(actor, deliverableId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "creator") {
        return fail(
          "FORBIDDEN",
          "Only the assigned Creator can submit deliverable URLs"
        );
      }

      const nowIso = getNow().toISOString();

      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(deliverables)
          .where(eq(deliverables.id, deliverableId))
          .limit(1);

        if (!existing) {
          return fail("NOT_FOUND", "Deliverable not found");
        }

        const [deal] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, existing.dealId))
          .limit(1);

        if (!deal) {
          return fail("NOT_FOUND", "Deal not found");
        }
        if (deal.creatorId !== actor.id) {
          return fail(
            "FORBIDDEN",
            "You can only submit deliverables for your own deals"
          );
        }
        if (deal.status !== "active") {
          return fail(
            "CONFLICT",
            "Deliverable submissions are only allowed for active deals"
          );
        }

        const parsed = submitDeliverableUrlSchema.safeParse(input);
        if (!parsed.success) {
          return fail(
            "VALIDATION_ERROR",
            "Validation failed",
            parsed.error.flatten().fieldErrors
          );
        }

        if (parsed.data.kind === "draft") {
          if (!canTransitionDeliverable(existing.status, "in_review", actor.role)) {
            return fail(
              "CONFLICT",
              `Cannot submit draft when deliverable status is "${existing.status}"`
            );
          }

          if (existing.status === "revision_requested") {
            const notes = await tx
              .select()
              .from(revisionNotes)
              .where(eq(revisionNotes.deliverableId, existing.id));
            const unresolvedCount = notes.filter((n) => !n.isResolved).length;
            if (unresolvedCount > 0) {
              return fail(
                "CONFLICT",
                `Please resolve all ${unresolvedCount} open revision note(s) before resubmitting`
              );
            }
          }

          const [updated] = await tx
            .update(deliverables)
            .set({
              draftUrl: parsed.data.draftUrl,
              status: "in_review",
              updatedAt: nowIso,
            })
            .where(eq(deliverables.id, existing.id))
            .returning();

          await tx.insert(activityLogs).values({
            id: `log_${crypto.randomUUID().slice(0, 8)}`,
            dealId: deal.id,
            actorId: actor.id,
            action:
              existing.status === "revision_requested"
                ? "DELIVERABLE_RESUBMITTED"
                : "DELIVERABLE_DRAFT_SUBMITTED",
            summary:
              existing.status === "revision_requested"
                ? `Creator resolved revisions and resubmitted draft for "${updated.title}".`
                : `Creator submitted draft for "${updated.title}" for review.`,
            payloadJson: JSON.stringify({
              deliverableId: updated.id,
              draftUrl: updated.draftUrl,
            }),
            createdAt: nowIso,
          });

          return { ok: true, data: { deliverable: updated } };
        }

        // kind === "live"
        if (existing.status !== "approved") {
          return fail(
            "CONFLICT",
            "Live proof URL can only be submitted after the draft is approved"
          );
        }

        const [updated] = await tx
          .update(deliverables)
          .set({
            liveUrl: parsed.data.liveUrl,
            updatedAt: nowIso,
          })
          .where(eq(deliverables.id, existing.id))
          .returning();

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          actorId: actor.id,
          action: "DELIVERABLE_LIVE_SUBMITTED",
          summary: `Creator submitted live proof URL for "${updated.title}".`,
          payloadJson: JSON.stringify({
            deliverableId: updated.id,
            liveUrl: updated.liveUrl,
          }),
          createdAt: nowIso,
        });

        return { ok: true, data: { deliverable: updated } };
      });
    },

    async reviewDeliverable(actor, deliverableId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (!isReviewerRole(actor.role)) {
        return fail(
          "FORBIDDEN",
          "Only Campaign Manager or Brand Admin can review deliverables"
        );
      }

      const nowIso = getNow().toISOString();

      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(deliverables)
          .where(eq(deliverables.id, deliverableId))
          .limit(1);

        if (!existing) {
          return fail("NOT_FOUND", "Deliverable not found");
        }

        const [deal] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, existing.dealId))
          .limit(1);

        if (!deal || deal.status !== "active") {
          return fail(
            "CONFLICT",
            "Deliverable review is only available for active deals"
          );
        }

        const parsed = reviewDeliverableSchema.safeParse(input);
        if (!parsed.success) {
          return fail(
            "VALIDATION_ERROR",
            "Validation failed",
            parsed.error.flatten().fieldErrors
          );
        }

        if (parsed.data.action === "request_revision") {
          if (
            !canTransitionDeliverable(
              existing.status,
              "revision_requested",
              actor.role
            )
          ) {
            return fail(
              "CONFLICT",
              `Cannot request revision when status is "${existing.status}"`
            );
          }

          const { timestampRef, comment } = parsed.data;
          const [updatedDel] = await tx
            .update(deliverables)
            .set({
              status: "revision_requested",
              updatedAt: nowIso,
            })
            .where(eq(deliverables.id, existing.id))
            .returning();

          const [note] = await tx
            .insert(revisionNotes)
            .values({
              id: `note_${crypto.randomUUID().slice(0, 8)}`,
              deliverableId: existing.id,
              authorId: actor.id,
              timestampRef,
              comment,
              isResolved: false,
              createdAt: nowIso,
            })
            .returning();

          await tx.insert(activityLogs).values({
            id: `log_${crypto.randomUUID().slice(0, 8)}`,
            dealId: deal.id,
            actorId: actor.id,
            action: "REVISION_REQUESTED",
            summary: `Requested revision on "${existing.title}" at ${timestampRef}: ${comment}`,
            payloadJson: JSON.stringify({
              deliverableId: existing.id,
              noteId: note.id,
              timestampRef,
            }),
            createdAt: nowIso,
          });

          return { ok: true, data: { deliverable: updatedDel, note } };
        }

        if (parsed.data.action === "approve") {
          if (!canTransitionDeliverable(existing.status, "approved", actor.role)) {
            return fail(
              "CONFLICT",
              `Cannot approve draft when status is "${existing.status}"`
            );
          }

          const [updatedDel] = await tx
            .update(deliverables)
            .set({
              status: "approved",
              updatedAt: nowIso,
            })
            .where(eq(deliverables.id, existing.id))
            .returning();

          await tx.insert(activityLogs).values({
            id: `log_${crypto.randomUUID().slice(0, 8)}`,
            dealId: deal.id,
            actorId: actor.id,
            action: "DELIVERABLE_APPROVED",
            summary: `Approved draft for "${existing.title}" — ready for creator to publish live.`,
            payloadJson: JSON.stringify({ deliverableId: existing.id }),
            createdAt: nowIso,
          });

          return { ok: true, data: { deliverable: updatedDel } };
        }

        // action === "verify_live"
        if (
          !canTransitionDeliverable(existing.status, "live_verified", actor.role)
        ) {
          return fail(
            "CONFLICT",
            `Cannot verify live when status is "${existing.status}"`
          );
        }
        if (!existing.liveUrl) {
          return fail(
            "CONFLICT",
            "Creator must submit a Live Proof URL before verification"
          );
        }

        const [updatedDel] = await tx
          .update(deliverables)
          .set({
            status: "live_verified",
            updatedAt: nowIso,
          })
          .where(eq(deliverables.id, existing.id))
          .returning();

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          actorId: actor.id,
          action: "DELIVERABLE_LIVE_VERIFIED",
          summary: `Verified live proof for "${existing.title}".`,
          payloadJson: JSON.stringify({
            deliverableId: existing.id,
            liveUrl: existing.liveUrl,
          }),
          createdAt: nowIso,
        });

        const allDeliverables = await tx
          .select()
          .from(deliverables)
          .where(eq(deliverables.dealId, deal.id));

        let dealAdvancedToFinance = false;
        let queuedPayout: PayoutRecord | null = null;

        if (
          shouldAdvanceDealToFinance(allDeliverables.map((d) => d.status)) &&
          canTransitionDeal(deal.status, "ready_for_finance", actor.role)
        ) {
          await tx
            .update(deals)
            .set({
              status: "ready_for_finance",
              updatedAt: nowIso,
            })
            .where(eq(deals.id, deal.id));

          const [existingPayout] = await tx
            .select()
            .from(payouts)
            .where(eq(payouts.dealId, deal.id))
            .limit(1);

          if (!existingPayout) {
            const calc = calculatePayout(deal.agreedAmount);
            const [payoutRow] = await tx
              .insert(payouts)
              .values({
                id: `pay_${crypto.randomUUID().slice(0, 8)}`,
                dealId: deal.id,
                financeId: null,
                grossAmount: calc.grossAmount,
                taxAmount: calc.taxAmount,
                netAmount: calc.netAmount,
                proofUrl: null,
                status: "pending",
                paidAt: null,
                createdAt: nowIso,
              })
              .returning();
            queuedPayout = payoutRow;
          } else {
            queuedPayout = existingPayout;
          }

          await tx.insert(activityLogs).values({
            id: `log_${crypto.randomUUID().slice(0, 8)}`,
            dealId: deal.id,
            actorId: actor.id,
            action: "DEAL_READY_FOR_FINANCE",
            summary:
              "All deliverables are live verified. Deal automatically transitioned to Ready for Finance and payout queued.",
            payloadJson: JSON.stringify({
              deliverableCount: allDeliverables.length,
              payoutId: queuedPayout.id,
            }),
            createdAt: nowIso,
          });

          dealAdvancedToFinance = true;
        }

        return {
          ok: true,
          data: {
            deliverable: updatedDel,
            dealAdvancedToFinance,
            payout: queuedPayout,
          },
        };
      });
    },

    async addRevisionNote(actor, deliverableId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (!isReviewerRole(actor.role)) {
        return fail(
          "FORBIDDEN",
          "Only Campaign Manager or Brand Admin can add revision notes"
        );
      }

      const nowIso = getNow().toISOString();

      return db.transaction(async (tx) => {
        const [deliverable] = await tx
          .select()
          .from(deliverables)
          .where(eq(deliverables.id, deliverableId))
          .limit(1);

        if (!deliverable) {
          return fail("NOT_FOUND", "Deliverable not found");
        }

        const [deal] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, deliverable.dealId))
          .limit(1);

        if (!deal || deal.status !== "active") {
          return fail(
            "CONFLICT",
            "Revision notes can only be added on active deals"
          );
        }
        if (
          deliverable.status !== "in_review" &&
          deliverable.status !== "revision_requested"
        ) {
          return fail(
            "CONFLICT",
            "Revision notes can only be added while a deliverable is in review or revision requested"
          );
        }

        const parsed = createRevisionNoteSchema.safeParse(input);
        if (!parsed.success) {
          return fail(
            "VALIDATION_ERROR",
            "Validation failed",
            parsed.error.flatten().fieldErrors
          );
        }

        const [created] = await tx
          .insert(revisionNotes)
          .values({
            id: `note_${crypto.randomUUID().slice(0, 8)}`,
            deliverableId: deliverable.id,
            authorId: actor.id,
            timestampRef: parsed.data.timestampRef,
            comment: parsed.data.comment,
            isResolved: false,
            createdAt: nowIso,
          })
          .returning();

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          actorId: actor.id,
          action: "REVISION_NOTE_ADDED",
          summary: `Added timestamped note (${created.timestampRef}) on "${deliverable.title}": ${created.comment}`,
          payloadJson: JSON.stringify({
            deliverableId: deliverable.id,
            noteId: created.id,
            timestampRef: created.timestampRef,
          }),
          createdAt: nowIso,
        });

        return { ok: true, data: { note: created } };
      });
    },

    async toggleRevisionNote(actor, noteId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }

      const nowIso = getNow().toISOString();

      return db.transaction(async (tx) => {
        const [note] = await tx
          .select()
          .from(revisionNotes)
          .where(eq(revisionNotes.id, noteId))
          .limit(1);

        if (!note) {
          return fail("NOT_FOUND", "Revision note not found");
        }

        const [deliverable] = await tx
          .select()
          .from(deliverables)
          .where(eq(deliverables.id, note.deliverableId))
          .limit(1);

        if (!deliverable) {
          return fail("NOT_FOUND", "Deliverable not found");
        }

        const [deal] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, deliverable.dealId))
          .limit(1);

        if (!deal) {
          return fail("NOT_FOUND", "Deal not found");
        }

        const isCreatorOwner =
          actor.role === "creator" && deal.creatorId === actor.id;
        if (!isCreatorOwner && !isReviewerRole(actor.role)) {
          return fail(
            "FORBIDDEN",
            "Not authorized to update this revision note"
          );
        }

        if (deal.status !== "active") {
          return fail(
            "CONFLICT",
            "Revision notes can only be updated while the deal is active"
          );
        }
        if (
          deliverable.status !== "in_review" &&
          deliverable.status !== "revision_requested"
        ) {
          return fail(
            "CONFLICT",
            "Revision notes can only be updated while the deliverable is in review or revision requested"
          );
        }

        const parsed = toggleRevisionNoteSchema.safeParse(input);
        if (!parsed.success) {
          return fail(
            "VALIDATION_ERROR",
            "Validation failed",
            parsed.error.flatten().fieldErrors
          );
        }

        const [updated] = await tx
          .update(revisionNotes)
          .set({ isResolved: parsed.data.isResolved })
          .where(eq(revisionNotes.id, note.id))
          .returning();

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          actorId: actor.id,
          action: parsed.data.isResolved
            ? "REVISION_NOTE_RESOLVED"
            : "REVISION_NOTE_REOPENED",
          summary: `${
            parsed.data.isResolved ? "Resolved" : "Reopened"
          } revision note (${note.timestampRef}) on "${deliverable.title}".`,
          payloadJson: JSON.stringify({
            deliverableId: deliverable.id,
            noteId: note.id,
            isResolved: parsed.data.isResolved,
          }),
          createdAt: nowIso,
        });

        return { ok: true, data: { note: updated } };
      });
    },
  };
}
