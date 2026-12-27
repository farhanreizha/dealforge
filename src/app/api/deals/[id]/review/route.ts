import crypto from "crypto";
import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { reviewDealSchema } from "@/modules/deals/schemas";
import { canTransitionDeal } from "@/modules/deals/state-machine";
import { canViewDeal } from "@/modules/deals/visibility";
import {
  generateDocumentNumber,
  generateVerifyHash,
} from "@/modules/documents/numbering";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  activityLogs,
  campaigns,
  deals,
  documents,
} from "@/server/db/schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const [existing] = await db
    .select()
    .from(deals)
    .where(eq(deals.id, id))
    .limit(1);

  if (!existing || !canViewDeal(existing, user)) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = reviewDealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const targetStatus = parsed.data.decision;
  if (!canTransitionDeal(existing.status, targetStatus, user.role)) {
    return NextResponse.json(
      {
        error: `Role "${user.role}" cannot transition deal from "${existing.status}" to "${targetStatus}"`,
      },
      { status: 403 }
    );
  }

  const now = new Date().toISOString();

  const result = await db.transaction(async (tx) => {
    const finalAmount =
      parsed.data.decision === "active" && parsed.data.agreedAmount !== undefined
        ? parsed.data.agreedAmount
        : existing.agreedAmount;

    const returnReason =
      parsed.data.decision === "returned"
        ? parsed.data.returnReason
        : parsed.data.decision === "rejected"
          ? parsed.data.returnReason ?? null
          : null;

    const [updatedDeal] = await tx
      .update(deals)
      .set({
        status: targetStatus,
        agreedAmount: finalAmount,
        returnReason,
        updatedAt: now,
      })
      .where(eq(deals.id, existing.id))
      .returning();

    let issuedDocument = null;

    if (parsed.data.decision === "active") {
      // Increment campaign spent budget
      const [campaign] = await tx
        .select()
        .from(campaigns)
        .where(eq(campaigns.id, existing.campaignId))
        .limit(1);

      if (campaign) {
        await tx
          .update(campaigns)
          .set({
            spentBudget: campaign.spentBudget + finalAmount,
          })
          .where(eq(campaigns.id, campaign.id));
      }

      // Auto-generate MoU document with sequential docNumber & unique verifyHash
      const [docCountRow] = await tx
        .select({ count: sql<number>`count(*)` })
        .from(documents)
        .where(eq(documents.docType, "mou"));
      const nextSeq = Number(docCountRow?.count ?? 0) + 1;

      const docNumber = generateDocumentNumber("mou", nextSeq);
      const verifyHash = generateVerifyHash("mou");

      const [createdDoc] = await tx
        .insert(documents)
        .values({
          id: `doc_${crypto.randomUUID().slice(0, 8)}`,
          dealId: existing.id,
          docType: "mou",
          docNumber,
          verifyHash,
          metadataJson: JSON.stringify({
            signedByBrand: user.name,
            agreedAmount: finalAmount,
            dealCode: existing.code,
          }),
          issuedAt: now,
        })
        .returning();

      issuedDocument = createdDoc;

      await tx.insert(activityLogs).values({
        id: `log_${crypto.randomUUID().slice(0, 8)}`,
        dealId: existing.id,
        actorId: user.id,
        action: "DEAL_LOCKED_MOU_ISSUED",
        summary: `Brand Admin locked deal and automatically issued MoU ${docNumber} (verify: ${verifyHash}).`,
        payloadJson: JSON.stringify({
          agreedAmount: finalAmount,
          docNumber,
          verifyHash,
        }),
        createdAt: now,
      });
    } else if (parsed.data.decision === "returned") {
      await tx.insert(activityLogs).values({
        id: `log_${crypto.randomUUID().slice(0, 8)}`,
        dealId: existing.id,
        actorId: user.id,
        action: "PITCH_RETURNED",
        summary: `Returned pitch to creator for revision: ${parsed.data.returnReason}`,
        payloadJson: JSON.stringify({
          returnReason: parsed.data.returnReason,
        }),
        createdAt: now,
      });
    } else if (parsed.data.decision === "rejected") {
      await tx.insert(activityLogs).values({
        id: `log_${crypto.randomUUID().slice(0, 8)}`,
        dealId: existing.id,
        actorId: user.id,
        action: "PITCH_REJECTED",
        summary: parsed.data.returnReason
          ? `Rejected pitch: ${parsed.data.returnReason}`
          : "Pitch was rejected during review.",
        payloadJson: JSON.stringify({
          returnReason: parsed.data.returnReason ?? null,
        }),
        createdAt: now,
      });
    }

    return { deal: updatedDeal, document: issuedDocument };
  });

  return NextResponse.json(result);
}
