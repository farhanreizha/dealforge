import crypto from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import {
  calculatePayout,
  canTransitionDeal,
} from "@/modules/deals/state-machine";
import {
  generateDocumentNumber,
  generateVerifyHash,
} from "@/modules/documents/numbering";
import { confirmPayoutSchema } from "@/modules/finance/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { activityLogs, deals, documents, payouts } from "@/server/db/schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ dealId: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "finance") {
    return NextResponse.json(
      { error: "Only Finance can confirm payout transfers" },
      { status: 403 }
    );
  }

  const { dealId } = await context.params;
  const [deal] = await db
    .select()
    .from(deals)
    .where(eq(deals.id, dealId))
    .limit(1);

  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }
  if (!canTransitionDeal(deal.status, "paid", user.role)) {
    return NextResponse.json(
      {
        error: `Cannot mark deal as paid from current status "${deal.status}"`,
      },
      { status: 409 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = confirmPayoutSchema.safeParse(body);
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
  const calc = calculatePayout(deal.agreedAmount);

  const result = await db.transaction(async (tx) => {
    // Ensure an Invoice document exists before settling
    const [existingInv] = await tx
      .select()
      .from(documents)
      .where(
        and(eq(documents.dealId, deal.id), eq(documents.docType, "invoice"))
      )
      .limit(1);

    let invoiceDoc = existingInv ?? null;
    if (!invoiceDoc) {
      const [countRow] = await tx
        .select({ count: sql<number>`count(*)` })
        .from(documents)
        .where(eq(documents.docType, "invoice"));
      const nextSeq = Number(countRow?.count ?? 0) + 1;
      const docNumber = generateDocumentNumber("invoice", nextSeq);
      const verifyHash = generateVerifyHash("invoice");

      const [created] = await tx
        .insert(documents)
        .values({
          id: `doc_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          docType: "invoice",
          docNumber,
          verifyHash,
          metadataJson: JSON.stringify({
            issuedByFinance: user.name,
            grossAmount: calc.grossAmount,
            taxAmount: calc.taxAmount,
            netAmount: calc.netAmount,
          }),
          issuedAt: now,
        })
        .returning();
      invoiceDoc = created;
    }

    const [existingPayout] = await tx
      .select()
      .from(payouts)
      .where(eq(payouts.dealId, deal.id))
      .limit(1);

    let payoutRow;
    if (!existingPayout) {
      const [createdPayout] = await tx
        .insert(payouts)
        .values({
          id: `pay_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          financeId: user.id,
          grossAmount: calc.grossAmount,
          taxAmount: calc.taxAmount,
          netAmount: calc.netAmount,
          proofUrl: parsed.data.proofUrl,
          status: "paid",
          paidAt: now,
          createdAt: now,
        })
        .returning();
      payoutRow = createdPayout;
    } else {
      const [updatedPayout] = await tx
        .update(payouts)
        .set({
          financeId: user.id,
          proofUrl: parsed.data.proofUrl,
          status: "paid",
          paidAt: now,
        })
        .where(eq(payouts.id, existingPayout.id))
        .returning();
      payoutRow = updatedPayout;
    }

    const [updatedDeal] = await tx
      .update(deals)
      .set({
        status: "paid",
        updatedAt: now,
      })
      .where(eq(deals.id, deal.id))
      .returning();

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      actorId: user.id,
      action: "PAYOUT_CONFIRMED",
      summary: parsed.data.notes
        ? `Finance confirmed payout transfer (${parsed.data.notes}). Deal marked Paid.`
        : "Finance confirmed payout transfer and attached proof receipt. Deal marked Paid.",
      payloadJson: JSON.stringify({
        netAmount: calc.netAmount,
        proofUrl: parsed.data.proofUrl,
        invoiceDocNumber: invoiceDoc.docNumber,
      }),
      createdAt: now,
    });

    return { deal: updatedDeal, payout: payoutRow, document: invoiceDoc };
  });

  return NextResponse.json(result);
}
