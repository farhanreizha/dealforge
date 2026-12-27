import { dealModule } from "@/modules/deals";
import { getSessionUser } from "@/server/auth/session";
import { dealResultToResponse } from "./_http";

export async function POST(request: Request) {
  const [user, body] = await Promise.all([
    getSessionUser(),
    request.json().catch(() => null),
  ]);

  const result = await dealModule.createPitch(user, body);
  return dealResultToResponse(result, 201);
}
