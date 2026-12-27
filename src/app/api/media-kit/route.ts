import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { updateMediaKitSchema } from "@/modules/media-kit/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { creatorProfiles } from "@/server/db/schema";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "creator") {
    return NextResponse.json(
      { error: "Only Creators have a Media Kit profile" },
      { status: 403 }
    );
  }

  const [profile] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, user.id))
    .limit(1);

  return NextResponse.json({ profile: profile ?? null });
}

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "creator") {
    return NextResponse.json(
      { error: "Only Creators can update their Media Kit" },
      { status: 403 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updateMediaKitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, user.id))
    .limit(1);

  const rateCardJson = parsed.data.rateCard
    ? JSON.stringify(parsed.data.rateCard)
    : existing?.rateCardJson ?? "{}";

  if (!existing) {
    const [created] = await db
      .insert(creatorProfiles)
      .values({
        id: `cp_${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        niche: parsed.data.niche,
        bio: parsed.data.bio,
        youtubeHandle: parsed.data.youtubeHandle ?? null,
        youtubeChannelId: parsed.data.youtubeChannelId ?? null,
        subscriberCount: parsed.data.subscriberCount ?? 0,
        avgViews: parsed.data.avgViews ?? 0,
        engagementRate: parsed.data.engagementRate ?? 0,
        rateCardJson,
        lastSyncedAt: null,
      })
      .returning();

    return NextResponse.json({ profile: created }, { status: 201 });
  }

  const [updated] = await db
    .update(creatorProfiles)
    .set({
      niche: parsed.data.niche,
      bio: parsed.data.bio,
      youtubeHandle:
        parsed.data.youtubeHandle !== undefined
          ? parsed.data.youtubeHandle
          : existing.youtubeHandle,
      youtubeChannelId:
        parsed.data.youtubeChannelId !== undefined
          ? parsed.data.youtubeChannelId
          : existing.youtubeChannelId,
      subscriberCount: parsed.data.subscriberCount ?? existing.subscriberCount,
      avgViews: parsed.data.avgViews ?? existing.avgViews,
      engagementRate: parsed.data.engagementRate ?? existing.engagementRate,
      rateCardJson,
    })
    .where(eq(creatorProfiles.id, existing.id))
    .returning();

  return NextResponse.json({ profile: updated });
}
