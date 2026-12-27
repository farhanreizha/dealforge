import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { canTransitionDeliverable } from "@/modules/deals/state-machine";
import { submitDeliverableUrlSchema } from "@/modules/deliverables/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  activityLogs,
  deals,
  deliverables,
  revisionNotes,
} from "@/server/db/schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "creator") {
    return NextResponse.json(
      { error: "Only the assigned Creator can submit deliverable URLs" },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const [existing] = await db
    .select()
    .from(deliverables)
    .where(eq(deliverables.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json(
      { error: "Deliverable not found" },
      { status: 404 }
    );
  }

  const [deal] = await db
    .select()
    .from(deals)
    .where(eq(deals.id, existing.dealId))
    .limit(1);

  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }
  if (deal.creatorId !== user.id) {
    return NextResponse.json(
      { error: "You can only submit deliverables for your own deals" },
      { status: 403 }
    );
  }
  if (deal.status !== "active") {
    return NextResponse.json(
      { error: "Deliverable submissions are only allowed for active deals" },
      { status: 409 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = submitDeliverableUrlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();

  if (parsed.data.kind === "draft") {
    if (!canTransitionDeliverable(existing.status, "in_review", user.role)) {
      return NextResponse.json(
        {
          error: `Cannot submit draft when deliverable status is "${existing.status}"`,
        },
        { status: 409 }
      );
    }

    if (existing.status === "revision_requested") {
      const notes = await db
        .select()
        .from(revisionNotes)
        .where(eq(revisionNotes.deliverableId, existing.id));
      const unresolvedCount = notes.filter((n) => !n.isResolved).length;
      if (unresolvedCount > 0) {
        return NextResponse.json(
          {
            error: `Please resolve all ${unresolvedCount} open revision note(s) before resubmitting`,
          },
          { status: 409 }
        );
      }
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(deliverables)
        .set({
          draftUrl: parsed.data.kind === "draft" ? parsed.data.draftUrl : existing.draftUrl,
          status: "in_review",
          updatedAt: now,
        })
        .where(eq(deliverables.id, existing.id))
        .returning();

      await tx.insert(activityLogs).values({
        id: `log_${crypto.randomUUID().slice(0, 8)}`,
        dealId: deal.id,
        actorId: user.id,
        action:
          existing.status === "revision_requested"
            ? "DELIVERABLE_RESUBMITTED"
            : "DELIVERABLE_DRAFT_SUBMITTED",
        summary:
          existing.status === "revision_requested"
            ? `Creator resolved revisions and resubmitted draft for "${row.title}".`
            : `Creator submitted draft for "${row.title}" for review.`,
        payloadJson: JSON.stringify({
          deliverableId: row.id,
          draftUrl: row.draftUrl,
        }),
        createdAt: now,
      });

      return row;
    });

    return NextResponse.json({ deliverable: updated });
  }

  // kind === "live"
  if (existing.status !== "approved") {
    return NextResponse.json(
      {
        error: "Live proof URL can only be submitted after the draft is approved",
      },
      { status: 409 }
    );
  }

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(deliverables)
      .set({
        liveUrl: parsed.data.kind === "live" ? parsed.data.liveUrl : existing.liveUrl,
        updatedAt: now,
      })
      .where(eq(deliverables.id, existing.id))
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      actorId: user.id,
      action: "DELIVERABLE_LIVE_SUBMITTED",
      summary: `Creator submitted live proof URL for "${row.title}".`,
      payloadJson: JSON.stringify({
        deliverableId: row.id,
        liveUrl: row.liveUrl,
      }),
      createdAt: now,
    });

    return row;
  });

  return NextResponse.json({ deliverable: updated });
}
