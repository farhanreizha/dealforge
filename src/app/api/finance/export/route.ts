import { NextResponse } from "next/server";
import { financeModule } from "@/modules/finance";
import { getSessionUser } from "@/server/auth/session";
import { moduleResultToResponse } from "@/server/http/module-result";

export async function GET() {
  const user = await getSessionUser();
  const result = await financeModule.exportFinancialReport(user);

  if (!result.ok) {
    return moduleResultToResponse(result);
  }

  return new NextResponse(Buffer.from(result.data.buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${result.data.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
