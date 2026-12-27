import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { createDeliverableSchema } from "@/modules/deliverables/schemas";
import { canViewDeal } from "@/modules/deals/visibility";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { activityLogs, deals, deliverables } from "@/server/db/schema";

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
      { error: "Only Campaign Manager or Brand Admin can add deliverables" },
      { status: 403 }
    );
  }

  const { id: dealId } = await context.params;
  const [deal] = await db
    .select()
    .from(deals)
    .where(eq(deals.id, dealId))
    .limit(1);

  if (!deal || !canViewDeal(deal, user)) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }
  if (deal.status !== "active") {
    return NextResponse.json(
      { error: "Deliverables can only be added to active deals" },
      { status: 409 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = createDeliverableSchema.safeParse(body);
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
  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(deliverables)
      .values({
        id: `del_${crypto.randomUUID().slice(0, 8)}`,
        dealId: deal.id,
        type: parsed.data.type,
        title: parsed.data.title,
        description: parsed.data.description,
        draftUrl: null,
        liveUrl: null,
        status: "pending",
        dueDate: parsed.data.dueDate,
        updatedAt: now,
      })
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      actorId: user.id,
      action: "DELIVERABLE_CREATED",
      summary: `Added deliverable "${row.title}" (${row.type}, due ${row.dueDate}).`,
      payloadJson: JSON.stringify({
        deliverableId: row.id,
        type: row.type,
        dueDate: row.dueDate,
      }),
      createdAt: now,
    });

    return row;
  });

  return NextResponse.json({ deliverable: created }, { status: 201 });
}
