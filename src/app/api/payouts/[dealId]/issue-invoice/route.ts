import crypto from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { calculatePayout } from "@/modules/deals/state-machine";
import {
  generateDocumentNumber,
  generateVerifyHash,
} from "@/modules/documents/numbering";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { activityLogs, deals, documents, payouts } from "@/server/db/schema";

export async function POST(
  _request: Request,
  context: { params: Promise<{ dealId: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "finance") {
    return NextResponse.json(
      { error: "Only Finance can issue payout invoices" },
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
  if (deal.status !== "ready_for_finance" && deal.status !== "paid") {
    return NextResponse.json(
      { error: "Invoice can only be issued for Ready for Finance deals" },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();

  const result = await db.transaction(async (tx) => {
    // Check if an invoice document already exists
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
      const calc = calculatePayout(deal.agreedAmount);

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

    // Ensure payout record exists and update to 'invoiced' (unless already paid)
    const [existingPayout] = await tx
      .select()
      .from(payouts)
      .where(eq(payouts.dealId, deal.id))
      .limit(1);

    const calc = calculatePayout(deal.agreedAmount);
    let payoutRow = existingPayout;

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
          proofUrl: null,
          status: "invoiced",
          paidAt: null,
          createdAt: now,
        })
        .returning();
      payoutRow = createdPayout;
    } else if (existingPayout.status === "pending") {
      const [updatedPayout] = await tx
        .update(payouts)
        .set({
          financeId: user.id,
          status: "invoiced",
        })
        .where(eq(payouts.id, existingPayout.id))
        .returning();
      payoutRow = updatedPayout;
    }

    await tx.insert(activityLogs).values({
      id: `log_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      actorId: user.id,
      action: "INVOICE_ISSUED",
      summary: `Finance issued verifiable Invoice ${invoiceDoc.docNumber} (verify: ${invoiceDoc.verifyHash}).`,
      payloadJson: JSON.stringify({
        docNumber: invoiceDoc.docNumber,
        verifyHash: invoiceDoc.verifyHash,
        netAmount: calc.netAmount,
      }),
      createdAt: now,
    });

    return { document: invoiceDoc, payout: payoutRow };
  });

  return NextResponse.json(result);
}
