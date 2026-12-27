import crypto from "crypto";
import ExcelJS from "exceljs";
import { and, desc, eq, sql } from "drizzle-orm";
import { buildCampaignBudgetData } from "@/modules/analytics/metrics";
import {
  calculatePayout,
  canTransitionDeal,
} from "@/modules/deals/state-machine";
import { filterVisibleDeals } from "@/modules/deals/visibility";
import {
  generateDocumentNumber,
  generateVerifyHash,
} from "@/modules/documents/numbering";
import { confirmPayoutSchema } from "@/modules/finance/schemas";
import type { SessionUser } from "@/server/auth/session";
import type { DealForgeDb } from "@/server/db";
import {
  activityLogs,
  campaigns,
  deals,
  documents,
  payouts,
  users,
} from "@/server/db/schema";

export type DealRecord = typeof deals.$inferSelect;
export type DocumentRecord = typeof documents.$inferSelect;
export type PayoutRecord = typeof payouts.$inferSelect;

/**
 * Minimal caller identity required by the Finance module.
 * SessionUser is structurally assignable without conversion.
 */
export type FinanceActor = Pick<SessionUser, "id" | "name" | "role">;

export type FinanceErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT";

export interface FinanceError {
  ok: false;
  code: FinanceErrorCode;
  message: string;
  details?: Record<string, string[] | undefined>;
}

export interface FinanceOk<T> {
  ok: true;
  data: T;
}

export type FinanceResult<T> = FinanceOk<T> | FinanceError;

export type IssueInvoiceResult = FinanceResult<{
  document: DocumentRecord;
  payout: PayoutRecord;
}>;

export type ConfirmPayoutResult = FinanceResult<{
  deal: DealRecord;
  payout: PayoutRecord;
  document: DocumentRecord;
}>;

export type ExportFinancialReportResult = FinanceResult<{
  buffer: Uint8Array;
  filename: string;
}>;

export interface FinanceModuleDeps {
  db: DealForgeDb;
  /** Optional clock for deterministic timestamps, invoice numbers, and filenames in tests. */
  now?: () => Date;
}

export interface FinanceModule {
  /**
   * Idempotently issue a verifiable Invoice (with PPh 2.5% metadata) and mark
   * the Deal's Payout as "invoiced".
   * Roles: Finance.
   */
  issueInvoice(
    actor: FinanceActor | null,
    dealId: string
  ): Promise<IssueInvoiceResult>;

  /**
   * Confirm a Payout transfer with proofUrl, ensuring an Invoice exists,
   * transitioning Deal -> "paid", and writing PAYOUT_CONFIRMED audit log.
   * Roles: Finance.
   */
  confirmPayout(
    actor: FinanceActor | null,
    dealId: string,
    input: unknown
  ): Promise<ConfirmPayoutResult>;

  /**
   * Generate a 2-sheet Excel (.xlsx) workbook with Deals & Payouts Ledger
   * (visible deals only) and Campaign Budget Utilization.
   * Roles: Finance, Brand Admin.
   */
  exportFinancialReport(
    actor: FinanceActor | null
  ): Promise<ExportFinancialReportResult>;
}

type FinanceTx = Parameters<Parameters<DealForgeDb["transaction"]>[0]>[0];

function fail(
  code: FinanceErrorCode,
  message: string,
  details?: Record<string, string[] | undefined>
): FinanceError {
  return details ? { ok: false, code, message, details } : { ok: false, code, message };
}

async function ensureInvoiceDocument(
  tx: FinanceTx,
  deal: DealRecord,
  actor: FinanceActor,
  calc: ReturnType<typeof calculatePayout>,
  nowDate: Date,
  nowIso: string
): Promise<{ document: DocumentRecord; created: boolean }> {
  const [existingInv] = await tx
    .select()
    .from(documents)
    .where(and(eq(documents.dealId, deal.id), eq(documents.docType, "invoice")))
    .limit(1);

  if (existingInv) {
    return { document: existingInv, created: false };
  }

  const [countRow] = await tx
    .select({ count: sql<number>`count(*)` })
    .from(documents)
    .where(eq(documents.docType, "invoice"));
  const nextSeq = Number(countRow?.count ?? 0) + 1;
  const docNumber = generateDocumentNumber("invoice", nextSeq, nowDate);
  const verifyHash = generateVerifyHash("invoice");

  const [createdDoc] = await tx
    .insert(documents)
    .values({
      id: `doc_${crypto.randomUUID().slice(0, 8)}`,
      dealId: deal.id,
      docType: "invoice",
      docNumber,
      verifyHash,
      metadataJson: JSON.stringify({
        issuedByFinance: actor.name,
        grossAmount: calc.grossAmount,
        taxAmount: calc.taxAmount,
        netAmount: calc.netAmount,
      }),
      issuedAt: nowIso,
    })
    .returning();

  return { document: createdDoc, created: true };
}

export function createFinanceModule(deps: FinanceModuleDeps): FinanceModule {
  const { db } = deps;
  const getNow = deps.now ?? (() => new Date());

  return {
    async issueInvoice(actor, dealId) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "finance") {
        return fail("FORBIDDEN", "Only Finance can issue payout invoices");
      }

      const nowDate = getNow();
      const nowIso = nowDate.toISOString();

      return db.transaction(async (tx) => {
        const [deal] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, dealId))
          .limit(1);

        if (!deal) {
          return fail("NOT_FOUND", "Deal not found");
        }
        if (deal.status !== "ready_for_finance" && deal.status !== "paid") {
          return fail(
            "CONFLICT",
            "Invoice can only be issued for Ready for Finance deals"
          );
        }

        const calc = calculatePayout(deal.agreedAmount);
        const { document: invoiceDoc, created: invoiceCreated } =
          await ensureInvoiceDocument(tx, deal, actor, calc, nowDate, nowIso);

        const [existingPayout] = await tx
          .select()
          .from(payouts)
          .where(eq(payouts.dealId, deal.id))
          .limit(1);

        let payoutRow: PayoutRecord;
        let payoutChanged = false;

        if (!existingPayout) {
          const [createdPayout] = await tx
            .insert(payouts)
            .values({
              id: `pay_${crypto.randomUUID().slice(0, 8)}`,
              dealId: deal.id,
              financeId: actor.id,
              grossAmount: calc.grossAmount,
              taxAmount: calc.taxAmount,
              netAmount: calc.netAmount,
              proofUrl: null,
              status: "invoiced",
              paidAt: null,
              createdAt: nowIso,
            })
            .returning();
          payoutRow = createdPayout;
          payoutChanged = true;
        } else if (existingPayout.status === "pending") {
          const [updatedPayout] = await tx
            .update(payouts)
            .set({
              financeId: actor.id,
              status: "invoiced",
            })
            .where(eq(payouts.id, existingPayout.id))
            .returning();
          payoutRow = updatedPayout;
          payoutChanged = true;
        } else {
          payoutRow = existingPayout;
        }

        if (invoiceCreated || payoutChanged) {
          await tx.insert(activityLogs).values({
            id: `log_${crypto.randomUUID().slice(0, 8)}`,
            dealId: deal.id,
            actorId: actor.id,
            action: "INVOICE_ISSUED",
            summary: `Finance issued verifiable Invoice ${invoiceDoc.docNumber} (verify: ${invoiceDoc.verifyHash}).`,
            payloadJson: JSON.stringify({
              docNumber: invoiceDoc.docNumber,
              verifyHash: invoiceDoc.verifyHash,
              netAmount: calc.netAmount,
            }),
            createdAt: nowIso,
          });
        }

        return { ok: true, data: { document: invoiceDoc, payout: payoutRow } };
      });
    },

    async confirmPayout(actor, dealId, input) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "finance") {
        return fail("FORBIDDEN", "Only Finance can confirm payout transfers");
      }

      const nowDate = getNow();
      const nowIso = nowDate.toISOString();

      return db.transaction(async (tx) => {
        const [deal] = await tx
          .select()
          .from(deals)
          .where(eq(deals.id, dealId))
          .limit(1);

        if (!deal) {
          return fail("NOT_FOUND", "Deal not found");
        }
        if (!canTransitionDeal(deal.status, "paid", actor.role)) {
          return fail(
            "CONFLICT",
            `Cannot mark deal as paid from current status "${deal.status}"`
          );
        }

        const parsed = confirmPayoutSchema.safeParse(input);
        if (!parsed.success) {
          return fail(
            "VALIDATION_ERROR",
            "Validation failed",
            parsed.error.flatten().fieldErrors
          );
        }

        const calc = calculatePayout(deal.agreedAmount);
        const { document: invoiceDoc } = await ensureInvoiceDocument(
          tx,
          deal,
          actor,
          calc,
          nowDate,
          nowIso
        );

        const [existingPayout] = await tx
          .select()
          .from(payouts)
          .where(eq(payouts.dealId, deal.id))
          .limit(1);

        let payoutRow: PayoutRecord;
        if (!existingPayout) {
          const [createdPayout] = await tx
            .insert(payouts)
            .values({
              id: `pay_${crypto.randomUUID().slice(0, 8)}`,
              dealId: deal.id,
              financeId: actor.id,
              grossAmount: calc.grossAmount,
              taxAmount: calc.taxAmount,
              netAmount: calc.netAmount,
              proofUrl: parsed.data.proofUrl,
              status: "paid",
              paidAt: nowIso,
              createdAt: nowIso,
            })
            .returning();
          payoutRow = createdPayout;
        } else {
          const [updatedPayout] = await tx
            .update(payouts)
            .set({
              financeId: actor.id,
              proofUrl: parsed.data.proofUrl,
              status: "paid",
              paidAt: nowIso,
            })
            .where(eq(payouts.id, existingPayout.id))
            .returning();
          payoutRow = updatedPayout;
        }

        const [updatedDeal] = await tx
          .update(deals)
          .set({
            status: "paid",
            updatedAt: nowIso,
          })
          .where(eq(deals.id, deal.id))
          .returning();

        await tx.insert(activityLogs).values({
          id: `log_${crypto.randomUUID().slice(0, 8)}`,
          dealId: deal.id,
          actorId: actor.id,
          action: "PAYOUT_CONFIRMED",
          summary: parsed.data.notes
            ? `Finance confirmed payout transfer (${parsed.data.notes}). Deal marked Paid.`
            : "Finance confirmed payout transfer and attached proof receipt. Deal marked Paid.",
          payloadJson: JSON.stringify({
            netAmount: calc.netAmount,
            proofUrl: parsed.data.proofUrl,
            invoiceDocNumber: invoiceDoc.docNumber,
          }),
          createdAt: nowIso,
        });

        return {
          ok: true,
          data: { deal: updatedDeal, payout: payoutRow, document: invoiceDoc },
        };
      });
    },

    async exportFinancialReport(actor) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }
      if (actor.role !== "finance" && actor.role !== "brand_admin") {
        return fail(
          "FORBIDDEN",
          "Only Finance or Brand Admin can export financial reports"
        );
      }

      const [allDeals, allCampaigns, allUsers, allPayouts, allDocs] =
        await Promise.all([
          db.select().from(deals).orderBy(desc(deals.createdAt)),
          db.select().from(campaigns).orderBy(desc(campaigns.createdAt)),
          db.select({ id: users.id, name: users.name }).from(users),
          db.select().from(payouts),
          db.select().from(documents),
        ]);

      const visibleDeals = filterVisibleDeals(allDeals, actor);
      const campaignMap = new Map(allCampaigns.map((c) => [c.id, c]));
      const userMap = new Map(allUsers.map((u) => [u.id, u]));
      const payoutMap = new Map(allPayouts.map((p) => [p.dealId, p]));

      const nowDate = getNow();
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "DealForge";
      workbook.created = nowDate;

      // Sheet 1: Deals & Payouts Ledger
      const ledgerSheet = workbook.addWorksheet("Payouts & Deals Ledger");
      ledgerSheet.columns = [
        { header: "Deal Code", key: "code", width: 16 },
        { header: "Deal Title", key: "title", width: 34 },
        { header: "Brand", key: "brand", width: 20 },
        { header: "Creator", key: "creator", width: 22 },
        { header: "Deal Status", key: "dealStatus", width: 18 },
        { header: "Gross (IDR)", key: "gross", width: 18 },
        { header: "PPh 2.5% (IDR)", key: "tax", width: 16 },
        { header: "Net Payout (IDR)", key: "net", width: 18 },
        { header: "Payout Status", key: "payoutStatus", width: 15 },
        { header: "MoU Number", key: "mouNumber", width: 24 },
        { header: "Invoice Number", key: "invNumber", width: 24 },
        { header: "Paid At", key: "paidAt", width: 16 },
      ];

      ledgerSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
      ledgerSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4F46E5" },
      };

      let totalGross = 0;
      let totalTax = 0;
      let totalNet = 0;

      for (const deal of visibleDeals) {
        const calc = calculatePayout(deal.agreedAmount);
        totalGross += calc.grossAmount;
        totalTax += calc.taxAmount;
        totalNet += calc.netAmount;

        const dealDocs = allDocs.filter((d) => d.dealId === deal.id);
        const mou = dealDocs.find((d) => d.docType === "mou");
        const inv = dealDocs.find((d) => d.docType === "invoice");
        const payout = payoutMap.get(deal.id);

        ledgerSheet.addRow({
          code: deal.code,
          title: deal.title,
          brand: campaignMap.get(deal.campaignId)?.brandName ?? "-",
          creator: userMap.get(deal.creatorId)?.name ?? "-",
          dealStatus: deal.status,
          gross: calc.grossAmount,
          tax: calc.taxAmount,
          net: calc.netAmount,
          payoutStatus: payout?.status ?? "not_queued",
          mouNumber: mou?.docNumber ?? "-",
          invNumber: inv?.docNumber ?? "-",
          paidAt: payout?.paidAt ? payout.paidAt.slice(0, 10) : "-",
        });
      }

      const totalRow = ledgerSheet.addRow({
        code: "TOTAL",
        title: `${visibleDeals.length} Deal(s)`,
        gross: totalGross,
        tax: totalTax,
        net: totalNet,
      });
      totalRow.font = { bold: true };

      // Sheet 2: Campaign Budget Utilization
      const budgetSheet = workbook.addWorksheet("Campaign Budgets");
      budgetSheet.columns = [
        { header: "Brand", key: "brand", width: 22 },
        { header: "Campaign Title", key: "title", width: 36 },
        { header: "Category", key: "category", width: 20 },
        { header: "Status", key: "status", width: 12 },
        { header: "Total Budget (IDR)", key: "total", width: 20 },
        { header: "Spent Budget (IDR)", key: "spent", width: 20 },
        { header: "Remaining (IDR)", key: "remaining", width: 20 },
        { header: "Utilization (%)", key: "pct", width: 16 },
      ];

      budgetSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
      budgetSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF059669" },
      };

      const budgetPoints = buildCampaignBudgetData(allCampaigns);
      const budgetPointMap = new Map(budgetPoints.map((b) => [b.id, b]));

      for (const cmp of allCampaigns) {
        const point = budgetPointMap.get(cmp.id);
        budgetSheet.addRow({
          brand: cmp.brandName,
          title: cmp.title,
          category: cmp.category,
          status: cmp.status,
          total: cmp.totalBudget,
          spent: cmp.spentBudget,
          remaining: point?.remainingBudget ?? 0,
          pct: point?.utilizationPct ?? 0,
        });
      }

      const arrayBuffer = await workbook.xlsx.writeBuffer();
      const today = nowDate.toISOString().slice(0, 10);

      return {
        ok: true,
        data: {
          buffer: new Uint8Array(arrayBuffer),
          filename: `DealForge-Financial-Report-${today}.xlsx`,
        },
      };
    },
  };
}
