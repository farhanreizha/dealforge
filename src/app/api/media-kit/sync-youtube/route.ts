import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { syncYouTubeSchema } from "@/modules/media-kit/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { creatorProfiles } from "@/server/db/schema";
import { fetchYouTubeChannelStats } from "@/server/services/youtube-sync";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "creator") {
    return NextResponse.json(
      { error: "Only Creators can sync YouTube stats" },
      { status: 403 }
    );
  }

  const body: unknown = await request.json().catch(() => ({}));
  const parsed = syncYouTubeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid sync parameters" },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, user.id))
    .limit(1);

  const stats = await fetchYouTubeChannelStats({
    youtubeChannelId: parsed.data.youtubeChannelId || existing?.youtubeChannelId,
    youtubeHandle: parsed.data.youtubeHandle || existing?.youtubeHandle,
  });

  if (!existing) {
    const [created] = await db
      .insert(creatorProfiles)
      .values({
        id: `cp_${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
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

    return NextResponse.json({ profile: created, source: stats.source });
  }

  const [updated] = await db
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

  return NextResponse.json({ profile: updated, source: stats.source });
}
