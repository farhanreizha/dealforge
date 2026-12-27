import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { updatePitchSchema } from "@/modules/deals/schemas";
import { canTransitionDeal } from "@/modules/deals/state-machine";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { activityLogs, creatorProfiles, deals } from "@/server/db/schema";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "creator") {
    return NextResponse.json(
      { error: "Only the pitch creator can revise this pitch" },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const [existing] = await db
    .select()
    .from(deals)
    .where(eq(deals.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }
  if (existing.creatorId !== user.id) {
    return NextResponse.json(
      { error: "You can only edit your own pitches" },
      { status: 403 }
    );
  }
  if (existing.status !== "draft" && existing.status !== "returned") {
    return NextResponse.json(
      { error: "Only draft or returned pitches can be edited" },
      { status: 409 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updatePitchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const targetStatus = parsed.data.mode;
  if (targetStatus === "submitted") {
    if (!canTransitionDeal(existing.status, "submitted", user.role)) {
      return NextResponse.json(
        { error: "Invalid status transition for this role" },
        { status: 409 }
      );
    }
  } else if (existing.status === "returned") {
    // Keep status as 'returned' when saving partial edits without resubmitting
  }

  const now = new Date().toISOString();
  const [profile] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, user.id))
    .limit(1);

  const snapshotJson =
    targetStatus === "submitted" && profile
      ? JSON.stringify({
          youtubeHandle: profile.youtubeHandle,
          niche: profile.niche,
          subscriberCount: profile.subscriberCount,
          avgViews: profile.avgViews,
          engagementRate: profile.engagementRate,
          capturedAt: now,
        })
      : existing.mediaKitSnapshotJson;

  const nextStatus =
    targetStatus === "submitted" ? "submitted" : existing.status;

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(deals)
      .set({
        title: parsed.data.title,
        pitchSummary: parsed.data.pitchSummary,
        agreedAmount: parsed.data.agreedAmount,
        status: nextStatus,
        returnReason: targetStatus === "submitted" ? null : existing.returnReason,
        mediaKitSnapshotJson: snapshotJson,
        updatedAt: now,
      })
      .where(eq(deals.id, existing.id))
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: existing.id,
      actorId: user.id,
      action:
        targetStatus === "submitted"
          ? existing.status === "returned"
            ? "PITCH_RESUBMITTED"
            : "PITCH_SUBMITTED"
          : "PITCH_UPDATED",
      summary:
        targetStatus === "submitted"
          ? `Creator submitted revised pitch (${row.title}) with refreshed Media Kit snapshot.`
          : `Creator updated pitch draft details.`,
      payloadJson: JSON.stringify({
        previousStatus: existing.status,
        nextStatus,
        agreedAmount: row.agreedAmount,
      }),
      createdAt: now,
    });

    return row;
  });

  return NextResponse.json({ deal: updated });
}
