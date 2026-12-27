import crypto from "crypto";
import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { createCampaignSchema } from "@/modules/campaigns/schemas";
import { getSessionUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { campaigns } from "@/server/db/schema";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(campaigns)
    .orderBy(desc(campaigns.createdAt));

  return NextResponse.json({ campaigns: rows });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "brand_admin") {
    return NextResponse.json(
      { error: "Only Brand Admin can create campaigns" },
      { status: 403 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = createCampaignSchema.safeParse(body);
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
  const id = `cmp_${crypto.randomUUID().slice(0, 8)}`;

  const [created] = await db
    .insert(campaigns)
    .values({
      id,
      brandAdminId: user.id,
      brandName: parsed.data.brandName,
      title: parsed.data.title,
      category: parsed.data.category,
      brief: parsed.data.brief,
      totalBudget: parsed.data.totalBudget,
      spentBudget: 0,
      status: "open",
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      createdAt: now,
    })
    .returning();

  return NextResponse.json({ campaign: created }, { status: 201 });
}
