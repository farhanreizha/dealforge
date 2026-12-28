import { campaignModule } from "@/modules/campaigns";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function GET() {
  const user = await getSessionUser();
  const result = await campaignModule.listCampaigns(user);
  return moduleResultToResponse(result);
}

export async function POST(request: Request) {
  const [user, body] = await Promise.all([
    getSessionUser(),
    request.json().catch(() => null),
  ]);

  const result = await campaignModule.createCampaign(user, body);
  return moduleResultToResponse(result, 201);
}
