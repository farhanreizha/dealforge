import crypto from "crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import {
  calculatePayout,
  canTransitionDeal,
  canTransitionDeliverable,
} from "@/modules/deals/state-machine";
import {
  reviewDeliverableSchema,
  shouldAdvanceDealToFinance,
} from "@/modules/deliverables/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  activityLogs,
  deals,
  deliverables,
  payouts,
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
      { error: "Only Campaign Manager or Brand Admin can review deliverables" },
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
      { error: "Deliverable review is only available for active deals" },
      { status: 409 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = reviewDeliverableSchema.safeParse(body);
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

  if (parsed.data.action === "request_revision") {
    if (
      !canTransitionDeliverable(existing.status, "revision_requested", user.role)
    ) {
      return NextResponse.json(
        {
          error: `Cannot request revision when status is "${existing.status}"`,
        },
        { status: 409 }
      );
    }

    const { timestampRef, comment } = parsed.data;
    const result = await db.transaction(async (tx) => {
      const [updatedDel] = await tx
        .update(deliverables)
        .set({
          status: "revision_requested",
          updatedAt: now,
        })
        .where(eq(deliverables.id, existing.id))
        .returning();

      const [note] = await tx
        .insert(revisionNotes)
        .values({
          id: `note_${crypto.randomUUID().slice(0, 8)}`,
          deliverableId: existing.id,
          authorId: user.id,
          timestampRef,
          comment,
          isResolved: false,
          createdAt: now,
        })
        .returning();

      await tx.insert(activityLogs).values({
        id: `log_${crypto.randomUUID().slice(0, 8)}`,
        dealId: deal.id,
        actorId: user.id,
        action: "REVISION_REQUESTED",
        summary: `Requested revision on "${existing.title}" at ${timestampRef}: ${comment}`,
        payloadJson: JSON.stringify({
          deliverableId: existing.id,
          noteId: note.id,
          timestampRef,
        }),
        createdAt: now,
      });

      return { deliverable: updatedDel, note };
    });

    return NextResponse.json(result);
  }

  if (parsed.data.action === "approve") {
    if (!canTransitionDeliverable(existing.status, "approved", user.role)) {
      return NextResponse.json(
        { error: `Cannot approve draft when status is "${existing.status}"` },
        { status: 409 }
      );
    }

    const updatedDel = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(deliverables)
        .set({
          status: "approved",
          updatedAt: now,
        })
        .where(eq(deliverables.id, existing.id))
        .returning();

      await tx.insert(activityLogs).values({
        id: `log_${crypto.randomUUID().slice(0, 8)}`,
        dealId: deal.id,
        actorId: user.id,
        action: "DELIVERABLE_APPROVED",
        summary: `Approved draft for "${existing.title}" — ready for creator to publish live.`,
        payloadJson: JSON.stringify({ deliverableId: existing.id }),
        createdAt: now,
      });

      return row;
    });

    return NextResponse.json({ deliverable: updatedDel });
  }

  // action === "verify_live"
  if (!canTransitionDeliverable(existing.status, "live_verified", user.role)) {
    return NextResponse.json(
      { error: `Cannot verify live when status is "${existing.status}"` },
      { status: 409 }
    );
  }
  if (!existing.liveUrl) {
    return NextResponse.json(
      { error: "Creator must submit a Live Proof URL before verification" },
      { status: 409 }
    );
  }

  const result = await db.transaction(async (tx) => {
    const [updatedDel] = await tx
      .update(deliverables)
      .set({
        status: "live_verified",
        updatedAt: now,
      })
      .where(eq(deliverables.id, existing.id))
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      actorId: user.id,
      action: "DELIVERABLE_LIVE_VERIFIED",
      summary: `Verified live proof for "${existing.title}".`,
      payloadJson: JSON.stringify({
        deliverableId: existing.id,
        liveUrl: existing.liveUrl,
      }),
      createdAt: now,
    });

    // Check if ALL deliverables in this deal are now live_verified
    const allDeliverables = await tx
      .select()
      .from(deliverables)
      .where(eq(deliverables.dealId, deal.id));

    let dealAdvancedToFinance = false;
    let createdPayout = null;

    if (
      shouldAdvanceDealToFinance(allDeliverables.map((d) => d.status)) &&
      canTransitionDeal(deal.status, "ready_for_finance", user.role)
    ) {
      await tx
        .update(deals)
        .set({
          status: "ready_for_finance",
          updatedAt: now,
        })
        .where(eq(deals.id, deal.id));

      const [existingPayout] = await tx
        .select()
        .from(payouts)
        .where(eq(payouts.dealId, deal.id))
        .limit(1);

      if (!existingPayout) {
        const calc = calculatePayout(deal.agreedAmount);
        const [payoutRow] = await tx
          .insert(payouts)
          .values({
            id: `pay_${crypto.randomUUID().slice(0, 8)}`,
            dealId: deal.id,
            financeId: null,
            grossAmount: calc.grossAmount,
            taxAmount: calc.taxAmount,
            netAmount: calc.netAmount,
            proofUrl: null,
            status: "pending",
            paidAt: null,
            createdAt: now,
          })
          .returning();
        createdPayout = payoutRow;
      }

      await tx.insert(activityLogs).values({
        id: `log_${crypto.randomUUID().slice(0, 8)}`,
        dealId: deal.id,
        actorId: user.id,
        action: "DEAL_READY_FOR_FINANCE",
        summary:
          "All deliverables are live verified. Deal automatically transitioned to Ready for Finance and payout queued.",
        payloadJson: JSON.stringify({
          deliverableCount: allDeliverables.length,
          payoutId: createdPayout?.id ?? null,
        }),
        createdAt: now,
      });

      dealAdvancedToFinance = true;
    }

    return {
      deliverable: updatedDel,
      dealAdvancedToFinance,
      payout: createdPayout,
    };
  });

  return NextResponse.json(result);
}
