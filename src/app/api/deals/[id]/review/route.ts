import { dealModule } from "@/modules/deals";
import { getSessionUser } from "@/server/auth/session";
import { dealResultToResponse } from "../../_http";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const [user, { id }, body] = await Promise.all([
    getSessionUser(),
    context.params,
    request.json().catch(() => null),
  ]);

  const result = await dealModule.reviewDeal(user, id, body);
  return dealResultToResponse(result);
}
