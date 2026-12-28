import { NextResponse } from "next/server";
import { authModule } from "@/modules/auth";
import { setSessionCookie } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const result = await authModule.loginWithPassword(body);

  if (!result.ok) {
    return moduleResultToResponse(result);
  }

  await setSessionCookie(result.data.user);
  return NextResponse.json({
    ok: true,
    redirectTo: result.data.redirectTo,
    user: result.data.user,
  });
}
