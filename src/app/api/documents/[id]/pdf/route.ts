import { documentModule } from "@/modules/documents";
import { getSessionUser } from "@/server/auth/session";
import {
  binaryResultToResponse,
  resolvePublicAppBaseUrl,
} from "@/server/http/module-result";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const [user, { id }] = await Promise.all([
    getSessionUser(),
    context.params,
  ]);

  const baseUrl = resolvePublicAppBaseUrl(request);
  const result = await documentModule.renderPdf(user, id, { baseUrl });
  return binaryResultToResponse(result, { contentType: "application/pdf" });
}
