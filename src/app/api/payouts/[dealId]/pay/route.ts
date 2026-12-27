import { financeModule } from "@/modules/finance";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function POST(
  request: Request,
  context: { params: Promise<{ dealId: string }> }
) {
  const [user, { dealId }, body] = await Promise.all([
    getSessionUser(),
    context.params,
    request.json().catch(() => null),
  ]);

  const result = await financeModule.confirmPayout(user, dealId, body);
  return moduleResultToResponse(result);
}
