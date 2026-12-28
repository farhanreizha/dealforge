import { fail, ok } from "@/modules/shared";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function GET() {
  const user = await getSessionUser();
  return moduleResultToResponse(
    user ? ok({ user }) : fail("UNAUTHORIZED", "Unauthorized")
  );
}
