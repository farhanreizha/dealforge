import { NextResponse } from "next/server";
import { documentModule } from "@/modules/documents";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const [user, { id }] = await Promise.all([
    getSessionUser(),
    context.params,
  ]);

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    new URL(request.url).origin;

  const result = await documentModule.renderPdf(user, id, { baseUrl });
  if (!result.ok) {
    return moduleResultToResponse(result);
  }

  return new NextResponse(Buffer.from(result.data.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${result.data.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
