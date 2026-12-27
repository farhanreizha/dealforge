import { createFinanceModule } from "@/modules/finance/finance-module";
import { db } from "@/server/db";

export { createFinanceModule } from "@/modules/finance/finance-module";
export type {
  ConfirmPayoutResult,
  DealRecord,
  DocumentRecord,
  ExportFinancialReportResult,
  FinanceActor,
  FinanceError,
  FinanceErrorCode,
  FinanceModule,
  FinanceModuleDeps,
  FinanceOk,
  FinanceResult,
  IssueInvoiceResult,
  PayoutRecord,
} from "@/modules/finance/finance-module";
export { calculatePayout } from "@/modules/deals/state-machine";
export {
  confirmPayoutSchema,
  type ConfirmPayoutInput,
} from "@/modules/finance/schemas";

/** Default production Finance module wired to the singleton SQLite database. */
export const financeModule = createFinanceModule({ db });
