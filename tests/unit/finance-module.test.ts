import ExcelJS from "exceljs";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFinanceModule } from "@/modules/finance";
import {
  activityLogs,
  campaigns,
  documents,
  payouts,
} from "@/server/db/schema";
import {
  seedCampaign,
  seedDeal,
  seedPayout,
  seedUsers,
  TEST_ACTORS,
} from "../helpers/fixtures";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const FIXED_NOW = new Date("2026-06-25T15:00:00.000Z");

const CREATOR = TEST_ACTORS.creator;
const MANAGER = TEST_ACTORS.manager;
const BRAND_ADMIN = TEST_ACTORS.brandAdmin;
const FINANCE = TEST_ACTORS.finance;

describe("Finance module (in-memory SQLite)", () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = await createTestDb();
    const now = FIXED_NOW.toISOString();

    await seedUsers(ctx.db, [CREATOR, MANAGER, BRAND_ADMIN, FINANCE], { now });
    await seedCampaign(ctx.db, {
      id: "cmp_1",
      brandAdminId: BRAND_ADMIN.id,
      totalBudget: 20_000_000,
      spentBudget: 12_000_000,
      createdAt: now,
    });
    await seedDeal(ctx.db, {
      id: "deal_ready",
      code: "DF-2026-001",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      title: "Ready for Payout Deal",
      pitchSummary: "Verified sponsorship.",
      agreedAmount: 10_000_000,
      status: "ready_for_finance",
      createdAt: "2026-06-20T10:00:00.000Z",
      updatedAt: "2026-06-20T10:00:00.000Z",
    });
    await seedDeal(ctx.db, {
      id: "deal_active",
      code: "DF-2026-002",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      title: "Still Active Deal",
      pitchSummary: "In production.",
      agreedAmount: 2_000_000,
      status: "active",
      createdAt: "2026-06-21T10:00:00.000Z",
      updatedAt: "2026-06-21T10:00:00.000Z",
    });
    await seedDeal(ctx.db, {
      id: "deal_draft",
      code: "DF-2026-003",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      title: "Creator Private Draft",
      pitchSummary: "",
      agreedAmount: 5_000_000,
      status: "draft",
      createdAt: "2026-06-22T10:00:00.000Z",
      updatedAt: "2026-06-22T10:00:00.000Z",
    });
    await seedPayout(ctx.db, {
      id: "pay_ready",
      dealId: "deal_ready",
      grossAmount: 10_000_000,
      taxAmount: 250_000,
      netAmount: 9_750_000,
      status: "pending",
      createdAt: "2026-06-20T10:00:00.000Z",
    });
  });

  afterEach(() => {
    ctx.close();
  });

  it("enforces authentication and RBAC across all 3 entry points", async () => {
    const mod = createFinanceModule({ db: ctx.db, now: () => FIXED_NOW });

    expect(await mod.issueInvoice(null, "deal_ready")).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
    expect(await mod.confirmPayout(null, "deal_ready", {})).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });
    expect(await mod.exportFinancialReport(null)).toMatchObject({
      ok: false,
      code: "UNAUTHORIZED",
    });

    // Only Finance can issue invoices or confirm payouts
    expect(await mod.issueInvoice(BRAND_ADMIN, "deal_ready")).toMatchObject({
      ok: false,
      code: "FORBIDDEN",
    });
    expect(
      await mod.confirmPayout(BRAND_ADMIN, "deal_ready", {
        proofUrl: "https://bank.example/receipt/1",
      })
    ).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Creator and Campaign Manager cannot export financial reports
    expect(await mod.exportFinancialReport(CREATOR)).toMatchObject({
      ok: false,
      code: "FORBIDDEN",
    });
    expect(await mod.exportFinancialReport(MANAGER)).toMatchObject({
      ok: false,
      code: "FORBIDDEN",
    });
  });

  it("issues an Invoice idempotently without duplicating documents or INVOICE_ISSUED audit logs", async () => {
    const mod = createFinanceModule({ db: ctx.db, now: () => FIXED_NOW });

    // Cannot issue invoice on an active deal
    const onActive = await mod.issueInvoice(FINANCE, "deal_active");
    expect(onActive).toMatchObject({ ok: false, code: "CONFLICT" });

    // First call issues Invoice and moves payout pending -> invoiced
    const first = await mod.issueInvoice(FINANCE, "deal_ready");
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect(first.data.document.docType).toBe("invoice");
    expect(first.data.document.docNumber).toBe("INV/DF/2026/06/0001");
    expect(first.data.document.verifyHash).toMatch(/^df-inv-[0-9a-f]{8}$/);
    expect(first.data.payout.status).toBe("invoiced");
    expect(first.data.payout.financeId).toBe(FINANCE.id);

    // Second call is strictly idempotent: same doc/payout, no extra audit log
    const second = await mod.issueInvoice(FINANCE, "deal_ready");
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    expect(second.data.document.id).toBe(first.data.document.id);
    expect(second.data.payout.id).toBe(first.data.payout.id);

    const invDocs = await ctx.db
      .select()
      .from(documents)
      .where(
        and(eq(documents.dealId, "deal_ready"), eq(documents.docType, "invoice"))
      );
    expect(invDocs).toHaveLength(1);

    const logs = await ctx.db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.dealId, "deal_ready"));
    expect(logs.map((l) => l.action)).toEqual(["INVOICE_ISSUED"]);
  });

  it("auto-issues an Invoice if needed during confirmPayout, marks Deal paid, and blocks double settlement", async () => {
    const mod = createFinanceModule({ db: ctx.db, now: () => FIXED_NOW });

    // Rejects invalid proof URL
    const badUrl = await mod.confirmPayout(FINANCE, "deal_ready", {
      proofUrl: "javascript:alert(1)",
    });
    expect(badUrl).toMatchObject({ ok: false, code: "VALIDATION_ERROR" });

    // Direct settlement without calling issueInvoice first auto-creates Invoice
    const settled = await mod.confirmPayout(FINANCE, "deal_ready", {
      proofUrl: "https://bank.example/receipt/trx-9901",
      notes: "BCA transfer batch #42",
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;

    expect(settled.data.deal.status).toBe("paid");
    expect(settled.data.payout.status).toBe("paid");
    expect(settled.data.payout.proofUrl).toBe(
      "https://bank.example/receipt/trx-9901"
    );
    expect(settled.data.payout.paidAt).toBe("2026-06-25T15:00:00.000Z");
    expect(settled.data.document.docNumber).toBe("INV/DF/2026/06/0001");

    // Double settlement is rejected
    const repeat = await mod.confirmPayout(FINANCE, "deal_ready", {
      proofUrl: "https://bank.example/receipt/trx-9902",
    });
    expect(repeat).toMatchObject({ ok: false, code: "CONFLICT" });

    const logs = await ctx.db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.dealId, "deal_ready"));
    expect(logs.map((l) => l.action)).toEqual(["PAYOUT_CONFIRMED"]);
  });

  it("exports a 2-sheet Excel ledger excluding private draft Deals and computing PPh 2.5% totals", async () => {
    const mod = createFinanceModule({ db: ctx.db, now: () => FIXED_NOW });

    // Issue invoice so invoice number appears in export
    await mod.issueInvoice(FINANCE, "deal_ready");

    const exported = await mod.exportFinancialReport(BRAND_ADMIN);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    expect(exported.data.filename).toBe(
      "DealForge-Financial-Report-2026-06-25.xlsx"
    );

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(exported.data.buffer) as unknown as ArrayBuffer);

    const ledger = wb.getWorksheet("Payouts & Deals Ledger");
    const budgets = wb.getWorksheet("Campaign Budgets");
    expect(ledger).toBeDefined();
    expect(budgets).toBeDefined();
    if (!ledger || !budgets) return;

    // Header + 2 visible deals (draft excluded!) + TOTAL row = 4 rows
    expect(ledger.rowCount).toBe(4);
    const totalRow = ledger.getRow(4);
    expect(totalRow.getCell(1).value).toBe("TOTAL");
    expect(totalRow.getCell(2).value).toBe("2 Deal(s)");
    expect(totalRow.getCell(6).value).toBe(12_000_000); // Gross
    expect(totalRow.getCell(7).value).toBe(300_000); // PPh 2.5%
    expect(totalRow.getCell(8).value).toBe(11_700_000); // Net

    // Campaign budget sheet: header + 1 campaign = 2 rows, 60% utilization, 0 overrun
    expect(budgets.rowCount).toBe(2);
    expect(budgets.getRow(2).getCell(7).value).toBe(8_000_000); // Remaining
    expect(budgets.getRow(2).getCell(8).value).toBe(60); // Utilization %
    expect(budgets.getRow(2).getCell(9).value).toBe(0); // Overrun
  });

  it("enforces Draft Privacy on issueInvoice and confirmPayout", async () => {
    const mod = createFinanceModule({ db: ctx.db, now: () => FIXED_NOW });

    const invOnDraft = await mod.issueInvoice(FINANCE, "deal_draft");
    expect(invOnDraft).toEqual({
      ok: false,
      code: "NOT_FOUND",
      message: "Deal not found",
    });

    const payOnDraft = await mod.confirmPayout(FINANCE, "deal_draft", {
      proofUrl: "https://bank.example/receipt/draft-probe",
    });
    expect(payOnDraft).toEqual({
      ok: false,
      code: "NOT_FOUND",
      message: "Deal not found",
    });
  });

  it("uses persisted payout amounts and surfaces Soft Budget Overrun in Financial Ledger Export", async () => {
    const mod = createFinanceModule({ db: ctx.db, now: () => FIXED_NOW });

    // Persist custom withholding on pay_ready and push cmp_1 into soft budget overrun (25M / 20M = 125%)
    await ctx.db
      .update(payouts)
      .set({ grossAmount: 10_000_000, taxAmount: 200_000, netAmount: 9_800_000 })
      .where(eq(payouts.id, "pay_ready"));

    await ctx.db
      .update(campaigns)
      .set({ spentBudget: 25_000_000 })
      .where(eq(campaigns.id, "cmp_1"));

    const exported = await mod.exportFinancialReport(FINANCE);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(exported.data.buffer) as unknown as ArrayBuffer);

    const ledger = wb.getWorksheet("Payouts & Deals Ledger");
    const budgets = wb.getWorksheet("Campaign Budgets");
    expect(ledger).toBeDefined();
    expect(budgets).toBeDefined();
    if (!ledger || !budgets) return;

    // Total includes all visible deals: persisted pay_ready (10M / 200k / 9.8M) + calculated deal_active (2M / 50k / 1.95M)
    const totalRow = ledger.getRow(4);
    expect(totalRow.getCell(6).value).toBe(12_000_000);
    expect(totalRow.getCell(7).value).toBe(250_000);
    expect(totalRow.getCell(8).value).toBe(11_750_000);

    // Campaign budget sheet surfaces unclamped utilization (125%) and 5M overrun
    expect(budgets.getRow(2).getCell(7).value).toBe(0); // Remaining
    expect(budgets.getRow(2).getCell(8).value).toBe(125); // Utilization %
    expect(budgets.getRow(2).getCell(9).value).toBe(5_000_000); // Overrun
  });

  it("creates missing payout rows on issueInvoice/confirmPayout, reuses pre-issued invoices, and stays idempotent on paid deals", async () => {
    const mod = createFinanceModule({ db: ctx.db, now: () => FIXED_NOW });

    // Remove the pre-seeded payout row so issueInvoice must create it
    await ctx.db.delete(payouts).where(eq(payouts.dealId, "deal_ready"));

    const issued = await mod.issueInvoice(FINANCE, "deal_ready");
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;
    expect(issued.data.payout).toMatchObject({
      dealId: "deal_ready",
      grossAmount: 10_000_000,
      taxAmount: 250_000,
      netAmount: 9_750_000,
      status: "invoiced",
    });

    // Confirm payout without optional notes -> reuses the pre-issued invoice
    const settled = await mod.confirmPayout(FINANCE, "deal_ready", {
      proofUrl: "https://bank.example/receipt/no-notes",
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    expect(settled.data.document.id).toBe(issued.data.document.id);
    expect(settled.data.deal.status).toBe("paid");

    // Re-calling issueInvoice on an already-paid deal is idempotent and writes no extra audit log
    const afterPaid = await mod.issueInvoice(FINANCE, "deal_ready");
    expect(afterPaid.ok).toBe(true);
    if (!afterPaid.ok) return;
    expect(afterPaid.data.document.id).toBe(issued.data.document.id);
    expect(afterPaid.data.payout.status).toBe("paid");

    const logs = await ctx.db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.dealId, "deal_ready"));
    expect(logs.map((l) => l.action)).toEqual([
      "INVOICE_ISSUED",
      "PAYOUT_CONFIRMED",
    ]);
  });
});
