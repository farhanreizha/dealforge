import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { createRevisionNoteSchema } from "@/modules/deliverables/schemas";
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
  if (user.role !== "campaign_manager" && user.role !== "brand_admin") {
    return NextResponse.json(
      { error: "Only Campaign Manager or Brand Admin can add revision notes" },
      { status: 403 }
    );
  }

  const { id: deliverableId } = await context.params;
  const [deliverable] = await db
    .select()
    .from(deliverables)
    .where(eq(deliverables.id, deliverableId))
    .limit(1);

  if (!deliverable) {
    return NextResponse.json(
      { error: "Deliverable not found" },
      { status: 404 }
    );
  }

  const [deal] = await db
    .select()
    .from(deals)
    .where(eq(deals.id, deliverable.dealId))
    .limit(1);

  if (!deal || deal.status !== "active") {
    return NextResponse.json(
      { error: "Revision notes can only be added on active deals" },
      { status: 409 }
    );
  }
  if (
    deliverable.status !== "in_review" &&
    deliverable.status !== "revision_requested"
  ) {
    return NextResponse.json(
      {
        error:
          "Revision notes can only be added while a deliverable is in review or revision requested",
      },
      { status: 409 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = createRevisionNoteSchema.safeParse(body);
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
  const note = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(revisionNotes)
      .values({
        id: `note_${crypto.randomUUID().slice(0, 8)}`,
        deliverableId: deliverable.id,
        authorId: user.id,
        timestampRef: parsed.data.timestampRef,
        comment: parsed.data.comment,
        isResolved: false,
        createdAt: now,
      })
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      actorId: user.id,
      action: "REVISION_NOTE_ADDED",
      summary: `Added timestamped note (${created.timestampRef}) on "${deliverable.title}": ${created.comment}`,
      payloadJson: JSON.stringify({
        deliverableId: deliverable.id,
        noteId: created.id,
        timestampRef: created.timestampRef,
      }),
      createdAt: now,
    });

    return created;
  });

  return NextResponse.json({ note }, { status: 201 });
}
