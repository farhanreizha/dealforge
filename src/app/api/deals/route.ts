import crypto from "crypto";
import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { pitchSubmissionSchema } from "@/modules/deals/schemas";
import { generateDealCode } from "@/modules/documents/numbering";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  activityLogs,
  campaigns,
  creatorProfiles,
  deals,
} from "@/server/db/schema";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "creator") {
    return NextResponse.json(
      { error: "Only Creators can submit sponsorship pitches" },
      { status: 403 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = pitchSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, parsed.data.campaignId))
    .limit(1);

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }
  if (campaign.status !== "open") {
    return NextResponse.json(
      { error: "This campaign is no longer accepting pitches" },
      { status: 409 }
    );
  }

  const [profile] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, user.id))
    .limit(1);

  const now = new Date().toISOString();
  const snapshotJson =
    parsed.data.mode === "submitted" && profile
      ? JSON.stringify({
          youtubeHandle: profile.youtubeHandle,
          niche: profile.niche,
          subscriberCount: profile.subscriberCount,
          avgViews: profile.avgViews,
          engagementRate: profile.engagementRate,
          capturedAt: now,
        })
      : "{}";

  const created = await db.transaction(async (tx) => {
    const [countRow] = await tx
      .select({ count: sql<number>`count(*)` })
      .from(deals);
    const nextSeq = Number(countRow?.count ?? 0) + 1;

    const dealId = `deal_${crypto.randomUUID().slice(0, 8)}`;
    const code = generateDealCode(nextSeq);

    const [inserted] = await tx
      .insert(deals)
      .values({
        id: dealId,
        code,
        campaignId: campaign.id,
        creatorId: user.id,
        title: parsed.data.title,
        pitchSummary: parsed.data.pitchSummary,
        agreedAmount: parsed.data.agreedAmount,
        status: parsed.data.mode,
        returnReason: null,
        mediaKitSnapshotJson: snapshotJson,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: inserted.id,
      actorId: user.id,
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
      createdAt: now,
    });

    return inserted;
  });

  return NextResponse.json({ deal: created }, { status: 201 });
}
