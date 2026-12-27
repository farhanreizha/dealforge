import { deliverableModule } from "@/modules/deliverables";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const [user, { id: deliverableId }, body] = await Promise.all([
    getSessionUser(),
    context.params,
    request.json().catch(() => null),
  ]);

  const result = await deliverableModule.addRevisionNote(
    user,
    deliverableId,
    body
  );
  return moduleResultToResponse(result, 201);
}
