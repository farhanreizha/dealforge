import { campaignModule } from "@/modules/campaigns";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const [user, { id }, body] = await Promise.all([
    getSessionUser(),
    context.params,
    request.json().catch(() => null),
  ]);

  const result = await campaignModule.updateCampaign(user, id, body);
  return moduleResultToResponse(result);
}
