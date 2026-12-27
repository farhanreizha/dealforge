import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { updateCampaignSchema } from "@/modules/campaigns/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { campaigns } from "@/server/db/schema";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "brand_admin") {
    return NextResponse.json(
      { error: "Only Brand Admin can update campaigns" },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const [existing] = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = updateCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const nextStartDate = parsed.data.startDate ?? existing.startDate;
  const nextEndDate = parsed.data.endDate ?? existing.endDate;
  if (nextEndDate < nextStartDate) {
    return NextResponse.json(
      { error: "End date must be on or after start date" },
      { status: 400 }
    );
  }

  if (
    parsed.data.totalBudget !== undefined &&
    parsed.data.totalBudget < existing.spentBudget
  ) {
    return NextResponse.json(
      { error: "Total budget cannot be lower than already spent budget" },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(campaigns)
    .set({
      brandName: parsed.data.brandName ?? existing.brandName,
      title: parsed.data.title ?? existing.title,
      category: parsed.data.category ?? existing.category,
      brief: parsed.data.brief ?? existing.brief,
      totalBudget: parsed.data.totalBudget ?? existing.totalBudget,
      startDate: nextStartDate,
      endDate: nextEndDate,
      status: parsed.data.status ?? existing.status,
    })
    .where(eq(campaigns.id, id))
    .returning();

  return NextResponse.json({ campaign: updated });
}
