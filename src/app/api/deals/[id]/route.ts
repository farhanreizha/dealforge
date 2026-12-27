import { dealModule } from "@/modules/deals";
import { getSessionUser } from "@/server/auth/session";
import { dealResultToResponse } from "../_http";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const [user, { id }, body] = await Promise.all([
    getSessionUser(),
    context.params,
    request.json().catch(() => null),
  ]);

  const result = await dealModule.revisePitch(user, id, body);
  return dealResultToResponse(result);
}
