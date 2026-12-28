import { dealModule } from "@/modules/deals";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function POST(request: Request) {
  const [user, body] = await Promise.all([
    getSessionUser(),
    request.json().catch(() => null),
  ]);

  const result = await dealModule.createPitch(user, body);
  return moduleResultToResponse(result, 201);
}
