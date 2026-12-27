import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { USER_ROLES, users } from "@/server/db/schema";
import { ROLE_HOME_PATH, setSessionCookie } from "@/server/auth/session";

const switchSchema = z.object({
  role: z.enum(USER_ROLES),
});

export async function POST(req: Request) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return NextResponse.json(
      { error: "Demo mode is disabled." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = switchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.role, parsed.data.role))
    .limit(1);

  if (!user) {
    return NextResponse.json(
      { error: "Akun demo belum di-seed. Jalankan npm run db:seed." },
      { status: 404 }
    );
  }

  await setSessionCookie({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organization: user.organization,
  });

  return NextResponse.json({
    ok: true,
    redirectTo: ROLE_HOME_PATH[user.role],
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organization: user.organization,
    },
  });
}
