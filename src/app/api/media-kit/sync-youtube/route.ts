import { mediaKitModule } from "@/modules/media-kit";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function POST(request: Request) {
  const [user, body] = await Promise.all([
    getSessionUser(),
    request.json().catch(() => ({})),
  ]);

  const result = await mediaKitModule.syncYouTube(user, body);
  return moduleResultToResponse(result);
}
