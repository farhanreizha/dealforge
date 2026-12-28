import { desc, eq } from "drizzle-orm";
import {
  createCampaignSchema,
  updateCampaignSchema,
} from "@/modules/campaigns/schemas";
import {
  fail,
  generateEntityId,
  ok,
  validationFail,
  type ModuleActor,
  type ModuleError,
  type ModuleErrorCode,
  type ModuleOk,
  type ModuleResult,
} from "@/modules/shared";
import type { DealForgeDb } from "@/server/db";
import { campaigns, type CampaignStatus } from "@/server/db/schema";

export type CampaignRecord = typeof campaigns.$inferSelect;

export type CampaignActor = ModuleActor;
export type CampaignErrorCode = ModuleErrorCode;
export type CampaignError = ModuleError;
export type CampaignOk<T> = ModuleOk<T>;
export type CampaignResult<T> = ModuleResult<T>;

export type ListCampaignsResult = CampaignResult<{
  campaigns: CampaignRecord[];
}>;
export type CreateCampaignResult = CampaignResult<{
  campaign: CampaignRecord;
}>;
export type UpdateCampaignResult = CampaignResult<{
  campaign: CampaignRecord;
}>;

const CAMPAIGN_TRANSITIONS: Record<CampaignStatus, readonly CampaignStatus[]> =
  {
    open: ["closed", "archived"],
    closed: ["open", "archived"],
    archived: [],
  };

export function canTransitionCampaign(
  from: CampaignStatus,
  to: CampaignStatus
): boolean {
  return CAMPAIGN_TRANSITIONS[from].includes(to);
}

export interface CampaignModuleDeps {
  db: DealForgeDb;
  /** Optional clock for deterministic timestamps in tests. */
  now?: () => Date;
}

export interface CampaignModule {
  /** List all Campaigns newest-first for any authenticated workspace member. */
  listCampaigns(actor: CampaignActor | null): Promise<ListCampaignsResult>;

  /** Create a new open Campaign owned by the Brand Admin actor. Roles: Brand Admin. */
  createCampaign(
    actor: CampaignActor | null,
    input: unknown
  ): Promise<CreateCampaignResult>;

  /**
   * Update a Campaign owned by the Brand Admin (`existing.brandAdminId === actor.id`).
   * Enforces Archived Campaign Lock, merged start/end date order, and Soft Budget
   * Overrun-compatible budget floors inside a transaction. Roles: Brand Admin (owner).
   */
  updateCampaign(
    actor: CampaignActor | null,
    campaignId: string,
    input: unknown
  ): Promise<UpdateCampaignResult>;
}

export function createCampaignModule(deps: CampaignModuleDeps): CampaignModule {
  const { db } = deps;
  const getNow = deps.now ?? (() => new Date());

  return {
    async listCampaigns(actor) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }

      const rows = await db
        .select()
        .from(campaigns)
        .orderBy(desc(campaigns.createdAt));

      return ok({ campaigns: rows });
    },

    async createCampaign(actor, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "brand_admin") {
        return fail("FORBIDDEN", "Only Brand Admin can create campaigns");
      }

      const parsed = createCampaignSchema.safeParse(input);
      if (!parsed.success) {
        return validationFail(parsed.error);
      }

      const nowIso = getNow().toISOString();
      const id = generateEntityId("cmp");

      const [created] = await db
        .insert(campaigns)
        .values({
          id,
          brandAdminId: actor.id,
          brandName: parsed.data.brandName,
          title: parsed.data.title,
          category: parsed.data.category,
          brief: parsed.data.brief,
          totalBudget: parsed.data.totalBudget,
          spentBudget: 0,
          status: "open",
          startDate: parsed.data.startDate,
          endDate: parsed.data.endDate,
          createdAt: nowIso,
        })
        .returning();

      return ok({ campaign: created });
    },

    async updateCampaign(actor, campaignId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "brand_admin") {
        return fail("FORBIDDEN", "Only Brand Admin can update campaigns");
      }

      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(campaigns)
          .where(eq(campaigns.id, campaignId))
          .limit(1);

        if (!existing) {
          return fail("NOT_FOUND", "Campaign not found");
        }
        if (existing.brandAdminId !== actor.id) {
          return fail("FORBIDDEN", "You can only manage campaigns you own");
        }
        if (existing.status === "archived") {
          return fail(
            "CONFLICT",
            "Archived campaigns are read-only and cannot be modified"
          );
        }

        const parsed = updateCampaignSchema.safeParse(input);
        if (!parsed.success) {
          return validationFail(parsed.error);
        }

        if (
          parsed.data.status !== undefined &&
          parsed.data.status !== existing.status &&
          !canTransitionCampaign(existing.status, parsed.data.status)
        ) {
          return fail(
            "CONFLICT",
            `Cannot transition campaign from "${existing.status}" to "${parsed.data.status}"`
          );
        }

        const nextStartDate = parsed.data.startDate ?? existing.startDate;
        const nextEndDate = parsed.data.endDate ?? existing.endDate;
        if (nextEndDate < nextStartDate) {
          return fail(
            "VALIDATION_ERROR",
            "End date must be on or after start date",
            { endDate: ["End date must be on or after start date"] }
          );
        }

        // Compatible with Soft Budget Overrun: allow keeping or raising totalBudget
        // on an already-overrun campaign, while blocking any reduction below spentBudget.
        if (
          parsed.data.totalBudget !== undefined &&
          parsed.data.totalBudget < existing.spentBudget &&
          parsed.data.totalBudget < existing.totalBudget
        ) {
          return fail(
            "CONFLICT",
            "Total budget cannot be lower than already spent budget"
          );
        }

        const [updated] = await tx
          .update(campaigns)
          .set({
            brandName: parsed.data.brandName ?? existing.brandName,
            title: parsed.data.title ?? existing.title,
            category: parsed.data.category ?? existing.category,
            brief: parsed.data.brief ?? existing.brief,
            totalBudget: parsed.data.totalBudget ?? existing.totalBudget,
            startDate: nextStartDate,
            endDate: nextEndDate,
            status: parsed.data.status ?? existing.status,
          })
          .where(eq(campaigns.id, existing.id))
          .returning();

        return ok({ campaign: updated });
      });
    },
  };
}
