import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { updateDeliverableSchema } from "@/modules/deliverables/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { activityLogs, deals, deliverables } from "@/server/db/schema";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "campaign_manager" && user.role !== "brand_admin") {
    return NextResponse.json(
      { error: "Only Campaign Manager or Brand Admin can edit deliverables" },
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

  if (!deal || deal.status !== "active") {
    return NextResponse.json(
      { error: "Deliverables can only be edited while the deal is active" },
      { status: 409 }
    );
  }
  if (existing.status === "live_verified") {
    return NextResponse.json(
      { error: "Verified deliverables cannot be modified" },
      { status: 409 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updateDeliverableSchema.safeParse(body);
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
  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(deliverables)
      .set({
        type: parsed.data.type ?? existing.type,
        title: parsed.data.title ?? existing.title,
        description: parsed.data.description ?? existing.description,
        dueDate: parsed.data.dueDate ?? existing.dueDate,
        updatedAt: now,
      })
      .where(eq(deliverables.id, existing.id))
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      actorId: user.id,
      action: "DELIVERABLE_UPDATED",
      summary: `Updated deliverable "${row.title}" (due ${row.dueDate}).`,
      payloadJson: JSON.stringify({ deliverableId: row.id }),
      createdAt: now,
    });

    return row;
  });

  return NextResponse.json({ deliverable: updated });
}
