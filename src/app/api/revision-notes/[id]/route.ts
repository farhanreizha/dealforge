import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { toggleRevisionNoteSchema } from "@/modules/deliverables/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  activityLogs,
  deals,
  deliverables,
  revisionNotes,
} from "@/server/db/schema";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const [note] = await db
    .select()
    .from(revisionNotes)
    .where(eq(revisionNotes.id, id))
    .limit(1);

  if (!note) {
    return NextResponse.json(
      { error: "Revision note not found" },
      { status: 404 }
    );
  }

  const [deliverable] = await db
    .select()
    .from(deliverables)
    .where(eq(deliverables.id, note.deliverableId))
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

  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const isCreatorOwner = user.role === "creator" && deal.creatorId === user.id;
  const isReviewer =
    user.role === "campaign_manager" || user.role === "brand_admin";

  if (!isCreatorOwner && !isReviewer) {
    return NextResponse.json(
      { error: "Not authorized to update this revision note" },
      { status: 403 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = toggleRevisionNoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(revisionNotes)
      .set({ isResolved: parsed.data.isResolved })
      .where(eq(revisionNotes.id, note.id))
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      actorId: user.id,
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
      createdAt: now,
    });

    return row;
  });

  return NextResponse.json({ note: updated });
}
