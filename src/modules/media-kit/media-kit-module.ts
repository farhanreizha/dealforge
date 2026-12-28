import crypto from "crypto";
import { eq } from "drizzle-orm";
import {
  syncYouTubeSchema,
  updateMediaKitSchema,
} from "@/modules/media-kit/schemas";
import type { SessionUser } from "@/server/auth/session";
import type { DealForgeDb } from "@/server/db";
import { creatorProfiles } from "@/server/db/schema";
import type { YouTubeSyncResult } from "@/server/services/youtube-sync";

export type CreatorProfileRecord = typeof creatorProfiles.$inferSelect;

/**
 * Minimal caller identity required by the Media Kit module.
 * SessionUser is structurally assignable without conversion.
 */
export type MediaKitActor = Pick<SessionUser, "id" | "name" | "role">;

export type MediaKitErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT";

export interface MediaKitError {
  ok: false;
  code: MediaKitErrorCode;
  message: string;
  details?: Record<string, string[] | undefined>;
}

export interface MediaKitOk<T> {
  ok: true;
  data: T;
}

export type MediaKitResult<T> = MediaKitOk<T> | MediaKitError;

export type GetMediaKitResult = MediaKitResult<{
  profile: CreatorProfileRecord | null;
}>;
export type SaveMediaKitResult = MediaKitResult<{
  profile: CreatorProfileRecord;
  /** True when this call created the profile (callers may answer 201). */
  created: boolean;
}>;
export type SyncYouTubeResult = MediaKitResult<{
  profile: CreatorProfileRecord;
  source: YouTubeSyncResult["source"];
}>;

/**
 * Seam for channel statistics. Two adapters exist today: the live YouTube Data API
 * (with a deterministic mock fallback when no key is configured) in production, and
 * a stub in tests.
 */
export type YouTubeStatsSource = (params: {
  youtubeChannelId?: string | null;
  youtubeHandle?: string | null;
}) => Promise<YouTubeSyncResult>;

export interface MediaKitModuleDeps {
  db: DealForgeDb;
  youtubeStats: YouTubeStatsSource;
}

export interface MediaKitModule {
  /** The Creator's own Media Kit profile, or `null` when none exists yet. Roles: Creator. */
  getMediaKit(actor: MediaKitActor | null): Promise<GetMediaKitResult>;

  /** Create or update the Creator's Media Kit (niche, bio, handles, stats, rate card). Roles: Creator. */
  saveMediaKit(
    actor: MediaKitActor | null,
    input: unknown
  ): Promise<SaveMediaKitResult>;

  /**
   * Pull channel stats through the YouTube stats source and persist them on the
   * Creator's Media Kit, creating the profile when needed. Roles: Creator.
   */
  syncYouTube(
    actor: MediaKitActor | null,
    input: unknown
  ): Promise<SyncYouTubeResult>;
}

function fail(
  code: MediaKitErrorCode,
  message: string,
  details?: Record<string, string[] | undefined>
): MediaKitError {
  return details ? { ok: false, code, message, details } : { ok: false, code, message };
}

export function createMediaKitModule(deps: MediaKitModuleDeps): MediaKitModule {
  const { db, youtubeStats } = deps;

  async function findProfile(userId: string) {
    const [profile] = await db
      .select()
      .from(creatorProfiles)
      .where(eq(creatorProfiles.userId, userId))
      .limit(1);
    return profile;
  }

  return {
    async getMediaKit(actor) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "creator") {
        return fail("FORBIDDEN", "Only Creators have a Media Kit profile");
      }

      const profile = await findProfile(actor.id);
      return { ok: true, data: { profile: profile ?? null } };
    },

    async saveMediaKit(actor, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "creator") {
        return fail("FORBIDDEN", "Only Creators can update their Media Kit");
      }

      const parsed = updateMediaKitSchema.safeParse(input);
      if (!parsed.success) {
        return fail(
          "VALIDATION_ERROR",
          "Validation failed",
          parsed.error.flatten().fieldErrors
        );
      }

      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(creatorProfiles)
          .where(eq(creatorProfiles.userId, actor.id))
          .limit(1);

        const rateCardJson = parsed.data.rateCard
          ? JSON.stringify(parsed.data.rateCard)
          : (existing?.rateCardJson ?? "{}");

        if (!existing) {
          const [created] = await tx
            .insert(creatorProfiles)
            .values({
              id: `cp_${crypto.randomUUID().slice(0, 8)}`,
              userId: actor.id,
              niche: parsed.data.niche,
              bio: parsed.data.bio ?? "",
              youtubeHandle: parsed.data.youtubeHandle ?? null,
              youtubeChannelId: parsed.data.youtubeChannelId ?? null,
              subscriberCount: parsed.data.subscriberCount ?? 0,
              avgViews: parsed.data.avgViews ?? 0,
              engagementRate: parsed.data.engagementRate ?? 0,
              rateCardJson,
              lastSyncedAt: null,
            })
            .returning();

          return { ok: true, data: { profile: created, created: true } };
        }

        const [updated] = await tx
          .update(creatorProfiles)
          .set({
            niche: parsed.data.niche,
            bio: parsed.data.bio !== undefined ? parsed.data.bio : existing.bio,
            youtubeHandle:
              parsed.data.youtubeHandle !== undefined
                ? parsed.data.youtubeHandle
                : existing.youtubeHandle,
            youtubeChannelId:
              parsed.data.youtubeChannelId !== undefined
                ? parsed.data.youtubeChannelId
                : existing.youtubeChannelId,
            subscriberCount:
              parsed.data.subscriberCount ?? existing.subscriberCount,
            avgViews: parsed.data.avgViews ?? existing.avgViews,
            engagementRate: parsed.data.engagementRate ?? existing.engagementRate,
            rateCardJson,
          })
          .where(eq(creatorProfiles.id, existing.id))
          .returning();

        return { ok: true, data: { profile: updated, created: false } };
      });
    },

    async syncYouTube(actor, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "creator") {
        return fail("FORBIDDEN", "Only Creators can sync YouTube stats");
      }

      const parsed = syncYouTubeSchema.safeParse(input);
      if (!parsed.success) {
        return fail(
          "VALIDATION_ERROR",
          "Invalid sync parameters",
          parsed.error.flatten().fieldErrors
        );
      }

      // Network call happens outside any transaction.
      const before = await findProfile(actor.id);
      const stats = await youtubeStats({
        youtubeChannelId:
          parsed.data.youtubeChannelId || before?.youtubeChannelId,
        youtubeHandle: parsed.data.youtubeHandle || before?.youtubeHandle,
      });

      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(creatorProfiles)
          .where(eq(creatorProfiles.userId, actor.id))
          .limit(1);

        if (!existing) {
          const [created] = await tx
            .insert(creatorProfiles)
            .values({
              id: `cp_${crypto.randomUUID().slice(0, 8)}`,
              userId: actor.id,
              niche: "Content Creator",
              bio: "",
              youtubeChannelId: stats.youtubeChannelId,
              youtubeHandle: stats.youtubeHandle,
              subscriberCount: stats.subscriberCount,
              avgViews: stats.avgViews,
              engagementRate: stats.engagementRate,
              rateCardJson: "{}",
              lastSyncedAt: stats.syncedAt,
            })
            .returning();

          return { ok: true, data: { profile: created, source: stats.source } };
        }

        const [updated] = await tx
          .update(creatorProfiles)
          .set({
            youtubeChannelId: stats.youtubeChannelId,
            youtubeHandle: stats.youtubeHandle,
            subscriberCount: stats.subscriberCount,
            avgViews: stats.avgViews,
            engagementRate: stats.engagementRate,
            lastSyncedAt: stats.syncedAt,
          })
          .where(eq(creatorProfiles.id, existing.id))
          .returning();

        return { ok: true, data: { profile: updated, source: stats.source } };
      });
    },
  };
}
