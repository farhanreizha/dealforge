import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import {
  createMediaKitModule,
  type MediaKitActor,
  type YouTubeStatsSource,
} from "@/modules/media-kit";
import { creatorProfiles, users } from "@/server/db/schema";
import {
  buildMockYouTubeStats,
  fetchYouTubeChannelStats,
} from "@/server/services/youtube-sync";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const NOW = new Date("2026-06-28T09:00:00.000Z");

const CREATOR: MediaKitActor = {
  id: "usr_creator_1",
  name: "Raka Tech",
  role: "creator",
};
const OTHER_CREATOR: MediaKitActor = {
  id: "usr_creator_2",
  name: "Sinta Lifestyle",
  role: "creator",
};
const MANAGER: MediaKitActor = {
  id: "usr_manager_1",
  name: "Dina Manager",
  role: "campaign_manager",
};

describe("Media Kit module (in-memory SQLite + stub YouTube source)", () => {
  let ctx: TestDbContext;
  let youtubeStats: Mock<YouTubeStatsSource>;

  beforeEach(async () => {
    ctx = await createTestDb();
    const iso = NOW.toISOString();
    await ctx.db.insert(users).values(
      [CREATOR, OTHER_CREATOR, MANAGER].map((u) => ({
        id: u.id,
        name: u.name,
        email: `${u.id}@dealforge.dev`,
        passwordHash: "hash",
        role: u.role,
        createdAt: iso,
        updatedAt: iso,
      }))
    );

    youtubeStats = vi.fn<YouTubeStatsSource>(async (params) => ({
      youtubeChannelId: params.youtubeChannelId || "UC_STUB_CHANNEL",
      youtubeHandle: params.youtubeHandle || "@stubbed",
      subscriberCount: 120_000,
      avgViews: 30_000,
      engagementRate: 6.2,
      source: "youtube_api",
      syncedAt: iso,
    }));
  });

  afterEach(() => {
    ctx.close();
  });

  const build = () => createMediaKitModule({ db: ctx.db, youtubeStats });

  it("enforces authentication and the Creator role on every entry point", async () => {
    const mod = build();

    expect(await mod.getMediaKit(null)).toMatchObject({ ok: false, code: "UNAUTHORIZED" });
    expect(await mod.saveMediaKit(null, {})).toMatchObject({ ok: false, code: "UNAUTHORIZED" });
    expect(await mod.syncYouTube(null, {})).toMatchObject({ ok: false, code: "UNAUTHORIZED" });

    expect(await mod.getMediaKit(MANAGER)).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(
      await mod.saveMediaKit(MANAGER, { niche: "Tech" })
    ).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(await mod.syncYouTube(MANAGER, {})).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(youtubeStats).not.toHaveBeenCalled();
  });

  it("creates then updates a Media Kit, normalising handles and preserving unspecified stats and rate card", async () => {
    const mod = build();

    expect(await mod.getMediaKit(CREATOR)).toEqual({ ok: true, data: { profile: null } });

    const invalid = await mod.saveMediaKit(CREATOR, { niche: "x" });
    expect(invalid).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });
    if (!invalid.ok) expect(invalid.details?.niche).toBeDefined();

    const created = await mod.saveMediaKit(CREATOR, {
      niche: "Tech & Productivity",
      bio: "Keyboards and desk setups.",
      youtubeHandle: "rakatech",
      youtubeChannelId: "UC_RAKA_01",
      subscriberCount: 250_000,
      rateCard: { youtube_video: 15_000_000, reels: 4_000_000 },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.data.created).toBe(true);
    expect(created.data.profile.youtubeHandle).toBe("@rakatech");
    expect(created.data.profile.youtubeChannelId).toBe("UC_RAKA_01");
    expect(created.data.profile.subscriberCount).toBe(250_000);
    expect(JSON.parse(created.data.profile.rateCardJson)).toEqual({
      youtube_video: 15_000_000,
      reels: 4_000_000,
    });

    // Partial update omitting bio, handles, stats, and rateCard preserves stored values
    const updated = await mod.saveMediaKit(CREATOR, {
      niche: "Tech Reviews",
    });
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(updated.data.created).toBe(false);
    expect(updated.data.profile.id).toBe(created.data.profile.id);
    expect(updated.data.profile.niche).toBe("Tech Reviews");
    expect(updated.data.profile.bio).toBe("Keyboards and desk setups.");
    expect(updated.data.profile.subscriberCount).toBe(250_000);
    expect(updated.data.profile.youtubeHandle).toBe("@rakatech");
    expect(updated.data.profile.youtubeChannelId).toBe("UC_RAKA_01");
    expect(JSON.parse(updated.data.profile.rateCardJson).reels).toBe(4_000_000);

    // Explicit empty strings / null clear optional handle and channel id
    const cleared = await mod.saveMediaKit(CREATOR, {
      niche: "Tech Reviews",
      bio: "Updated bio.",
      youtubeHandle: "",
      youtubeChannelId: null,
    });
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;
    expect(cleared.data.profile.bio).toBe("Updated bio.");
    expect(cleared.data.profile.youtubeHandle).toBeNull();
    expect(cleared.data.profile.youtubeChannelId).toBeNull();

    const rows = await ctx.db.select().from(creatorProfiles);
    expect(rows).toHaveLength(1);

    // Each Creator only ever sees their own profile
    expect(await mod.getMediaKit(OTHER_CREATOR)).toEqual({
      ok: true,
      data: { profile: null },
    });
  });

  it("syncs YouTube stats through the injected source, creating the profile when missing", async () => {
    const mod = build();

    const invalid = await mod.syncYouTube(CREATOR, { youtubeHandle: "x".repeat(101) });
    expect(invalid).toMatchObject({
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Invalid sync parameters",
    });
    if (!invalid.ok) {
      expect(invalid.details?.youtubeHandle).toBeDefined();
    }

    const first = await mod.syncYouTube(CREATOR, { youtubeHandle: "@rakatech" });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(youtubeStats).toHaveBeenCalledWith({
      youtubeChannelId: undefined,
      youtubeHandle: "@rakatech",
    });
    expect(first.data.source).toBe("youtube_api");
    expect(first.data.profile).toMatchObject({
      niche: "Content Creator",
      youtubeHandle: "@rakatech",
      subscriberCount: 120_000,
      avgViews: 30_000,
      engagementRate: 6.2,
      lastSyncedAt: NOW.toISOString(),
    });
  });

  it("keeps hand-edited fields on sync and reuses the stored handle when none is given", async () => {
    const mod = build();

    await mod.saveMediaKit(CREATOR, {
      niche: "Tech",
      bio: "Hand-written bio.",
      youtubeHandle: "@rakatech",
      youtubeChannelId: "UC_RAKA",
      rateCard: { story: 500_000 },
    });

    const synced = await mod.syncYouTube(CREATOR, {});
    expect(synced.ok).toBe(true);
    if (!synced.ok) return;

    expect(youtubeStats).toHaveBeenCalledWith({
      youtubeChannelId: "UC_RAKA",
      youtubeHandle: "@rakatech",
    });
    expect(synced.data.profile.niche).toBe("Tech");
    expect(synced.data.profile.bio).toBe("Hand-written bio.");
    expect(JSON.parse(synced.data.profile.rateCardJson)).toEqual({ story: 500_000 });
    expect(synced.data.profile.subscriberCount).toBe(120_000);

    const [row] = await ctx.db
      .select()
      .from(creatorProfiles)
      .where(eq(creatorProfiles.userId, CREATOR.id));
    expect(row.lastSyncedAt).toBe(NOW.toISOString());
  });
});

describe("YouTube stats adapter (offline)", () => {
  const now = () => NOW;

  it("falls back to deterministic mock stats when no API key is configured", async () => {
    const fetchImpl = vi.fn();
    const result = await fetchYouTubeChannelStats(
      { youtubeHandle: "@rakatechstudio" },
      { apiKey: "", fetchImpl: fetchImpl as unknown as typeof fetch, now }
    );

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(result).toEqual(buildMockYouTubeStats("@rakatechstudio", NOW));
    expect(result.source).toBe("mock_fallback");
  });

  it("parses a YouTube Data API response into channel stats", async () => {
    const fetchImpl = vi.fn(
      async (_input: RequestInfo | URL) =>
        new Response(
          JSON.stringify({
            items: [
              {
                id: "UC_REAL",
                snippet: { customUrl: "rakatech" },
                statistics: {
                  subscriberCount: "200000",
                  viewCount: "10000000",
                  videoCount: "100",
                },
              },
            ],
          }),
          { status: 200 }
        )
    );

    const result = await fetchYouTubeChannelStats(
      { youtubeHandle: "@rakatech" },
      { apiKey: "test-key", fetchImpl: fetchImpl as unknown as typeof fetch, now }
    );

    const calledUrl = String(fetchImpl.mock.calls[0]?.[0]);
    expect(calledUrl).toContain("forHandle=rakatech");
    expect(result).toMatchObject({
      youtubeChannelId: "UC_REAL",
      youtubeHandle: "@rakatech",
      subscriberCount: 200_000,
      avgViews: 100_000,
      source: "youtube_api",
      syncedAt: NOW.toISOString(),
    });
    // avgViews / subscribers = 0.5 -> 0.5 * 14 = 7.0, within the 1.2..18 clamp
    expect(result.engagementRate).toBe(7);
  });

  it("queries by channel id when one is supplied", async () => {
    const fetchImpl = vi.fn(
      async (_input: RequestInfo | URL) =>
        new Response(
          JSON.stringify({
            items: [{ id: "UC_ABC", statistics: { subscriberCount: "0", viewCount: "0", videoCount: "0" } }],
          }),
          { status: 200 }
        )
    );

    const result = await fetchYouTubeChannelStats(
      { youtubeChannelId: "UC_ABC", youtubeHandle: "@ignored" },
      { apiKey: "test-key", fetchImpl: fetchImpl as unknown as typeof fetch, now }
    );

    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain("id=UC_ABC");
    expect(result.subscriberCount).toBe(0);
    expect(result.engagementRate).toBe(4.5);
  });

  it("falls back to mock stats on API errors, empty results, and network failures", async () => {
    const expected = buildMockYouTubeStats("@rakatech", NOW);
    const params = { youtubeHandle: "@rakatech" };

    const notOk = vi.fn(async () => new Response("quota", { status: 403 }));
    expect(
      await fetchYouTubeChannelStats(params, {
        apiKey: "k",
        fetchImpl: notOk as unknown as typeof fetch,
        now,
      })
    ).toEqual(expected);

    const empty = vi.fn(async () => new Response(JSON.stringify({ items: [] }), { status: 200 }));
    expect(
      await fetchYouTubeChannelStats(params, {
        apiKey: "k",
        fetchImpl: empty as unknown as typeof fetch,
        now,
      })
    ).toEqual(expected);

    const boom = vi.fn(async () => {
      throw new Error("network down");
    });
    expect(
      await fetchYouTubeChannelStats(params, {
        apiKey: "k",
        fetchImpl: boom as unknown as typeof fetch,
        now,
      })
    ).toEqual(expected);
  });

  it("handles non-numeric YouTube statistics and missing channel id without producing NaN or empty ids", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            items: [
              {
                statistics: {
                  subscriberCount: "not-a-number",
                  viewCount: "invalid",
                  videoCount: "NaN",
                },
              },
            ],
          }),
          { status: 200 }
        )
    );

    const result = await fetchYouTubeChannelStats(
      { youtubeHandle: "@malformed" },
      { apiKey: "test-key", fetchImpl: fetchImpl as unknown as typeof fetch, now }
    );

    expect(result.youtubeChannelId).toBe("UC_UNKNOWN");
    expect(result.subscriberCount).toBe(0);
    expect(result.avgViews).toBe(0);
    expect(result.engagementRate).toBe(4.5);
    expect(Number.isFinite(result.engagementRate)).toBe(true);
  });
});
