import { financeModule } from "@/modules/finance";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function POST(
  _request: Request,
  context: { params: Promise<{ dealId: string }> }
) {
  const [user, { dealId }] = await Promise.all([
    getSessionUser(),
    context.params,
  ]);

  const result = await financeModule.issueInvoice(user, dealId);
  return moduleResultToResponse(result);
}
