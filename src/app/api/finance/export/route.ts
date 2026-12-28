import { financeModule } from "@/modules/finance";
import { getSessionUser } from "@/server/auth/session";
import { binaryResultToResponse } from "@/server/http/module-result";

const XLSX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET() {
  const user = await getSessionUser();
  const result = await financeModule.exportFinancialReport(user);
  return binaryResultToResponse(result, { contentType: XLSX_CONTENT_TYPE });
}
