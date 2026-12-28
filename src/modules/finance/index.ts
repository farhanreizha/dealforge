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
export { calculatePayout, type PayoutCalculation } from "@/modules/finance/payout";
export type { ConfirmPayoutInput } from "@/modules/finance/schemas";

/** Default production Finance module wired to the singleton SQLite database. */
export const financeModule = createFinanceModule({ db });
