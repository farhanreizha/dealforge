import { NextResponse } from "next/server";
import { mediaKitModule } from "@/modules/media-kit";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function GET() {
  const user = await getSessionUser();
  const result = await mediaKitModule.getMediaKit(user);
  return moduleResultToResponse(result);
}

export async function PUT(request: Request) {
  const [user, body] = await Promise.all([
    getSessionUser(),
    request.json().catch(() => null),
  ]);

  const result = await mediaKitModule.saveMediaKit(user, body);
  if (!result.ok) {
    return moduleResultToResponse(result);
  }

  return NextResponse.json(
    { profile: result.data.profile },
    { status: result.data.created ? 201 : 200 }
  );
}
