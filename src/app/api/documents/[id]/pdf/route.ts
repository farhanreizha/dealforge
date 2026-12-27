import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { documents } from "@/server/db/schema";
import { getDealRoomById } from "@/server/services/dashboard-data";
import { generateVerifiablePdfBuffer } from "@/server/services/pdf-generator";
import { canViewDeal } from "@/modules/deals/visibility";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id))
    .limit(1);

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const deal = await getDealRoomById(doc.dealId);
  if (!deal || !canViewDeal(deal, user)) {
    return NextResponse.json({ error: "Associated deal not found" }, { status: 404 });
  }

  if (user.role === "creator" && deal.creatorId !== user.id) {
    return NextResponse.json(
      { error: "You can only download documents for your own deals" },
      { status: 403 }
    );
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    new URL(request.url).origin;
  const verifyUrl = `${baseUrl}/verify/${doc.verifyHash}`;

  const pdfBuffer = await generateVerifiablePdfBuffer({
    docType: doc.docType,
    docNumber: doc.docNumber,
    verifyHash: doc.verifyHash,
    issuedAt: doc.issuedAt,
    verifyUrl,
    dealCode: deal.code,
    dealTitle: deal.title,
    dealStatus: deal.status,
    brandName: deal.campaign?.brandName ?? "Brand",
    campaignTitle: deal.campaign?.title ?? "Campaign",
    creatorName: deal.creator?.name ?? "Creator",
    creatorOrganization: deal.creator?.organization ?? "Independent",
    agreedAmount: deal.agreedAmount,
    deliverables: deal.deliverables.map((d) => ({
      title: d.title,
      type: d.type,
      dueDate: d.dueDate,
      status: d.status,
    })),
    payoutStatus: deal.payout?.status ?? null,
    paidAt: deal.payout?.paidAt ?? null,
    proofUrl: deal.payout?.proofUrl ?? null,
  });

  const safeFileName = `DealForge-${doc.docType.toUpperCase()}-${deal.code}.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeFileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
