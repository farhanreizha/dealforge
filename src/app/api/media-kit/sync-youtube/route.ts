import { mediaKitModule } from "@/modules/media-kit";
import { getSessionUser } from "@/server/auth/session";
import {
  moduleResultToResponse,
  parseOptionalJsonBody,
} from "@/server/http/module-result";

export async function POST(request: Request) {
  const [user, body] = await Promise.all([
    getSessionUser(),
    parseOptionalJsonBody(request),
  ]);

  const result = await mediaKitModule.syncYouTube(user, body);
  return moduleResultToResponse(result);
}
