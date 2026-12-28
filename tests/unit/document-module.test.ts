import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDocumentModule } from "@/modules/documents";
import { campaigns, deals, documents, users } from "@/server/db/schema";
import {
  seedCampaign,
  seedDeal,
  seedDeliverable,
  seedPayout,
  seedUsers,
  TEST_ACTORS,
} from "../helpers/fixtures";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const FIXED_NOW = new Date("2026-06-28T09:00:00.000Z");

const CREATOR = TEST_ACTORS.creator;
const OTHER_CREATOR = TEST_ACTORS.otherCreator;
const BRAND_ADMIN = TEST_ACTORS.brandAdmin;
const FINANCE = TEST_ACTORS.finance;

describe("Document module (in-memory SQLite + PDF/QR)", () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = await createTestDb();
    const now = FIXED_NOW.toISOString();

    await seedUsers(ctx.db, [CREATOR, OTHER_CREATOR, BRAND_ADMIN, FINANCE], {
      now,
    });
    await seedCampaign(ctx.db, {
      id: "cmp_1",
      brandAdminId: BRAND_ADMIN.id,
      totalBudget: 20_000_000,
      spentBudget: 15_000_000,
      createdAt: now,
    });
    await seedDeal(ctx.db, {
      id: "deal_paid",
      code: "DF-2026-001",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      title: "Kinetix Pro Keyboard Review",
      pitchSummary: "Full 12-minute review.",
      agreedAmount: 15_000_000,
      status: "paid",
      createdAt: now,
      updatedAt: now,
    });
    await seedDeal(ctx.db, {
      id: "deal_rejected",
      code: "DF-2026-002",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      title: "Cancelled Deal",
      pitchSummary: "Cancelled after MoU.",
      agreedAmount: 5_000_000,
      status: "rejected",
      createdAt: now,
      updatedAt: now,
    });
    await seedDeal(ctx.db, {
      id: "deal_draft",
      code: "DF-2026-003",
      campaignId: "cmp_1",
      creatorId: CREATOR.id,
      title: "Private Draft Deal",
      pitchSummary: "",
      agreedAmount: 0,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });
    await seedDeliverable(ctx.db, {
      id: "del_1",
      dealId: "deal_paid",
      description: "12-minute review",
      draftUrl: "https://drive.google.com/file/draft",
      liveUrl: "https://youtube.com/watch?v=live",
      status: "live_verified",
      dueDate: "2026-06-25",
      updatedAt: now,
    });
    await seedPayout(ctx.db, {
      id: "pay_1",
      dealId: "deal_paid",
      financeId: FINANCE.id,
      grossAmount: 15_000_000,
      taxAmount: 375_000,
      netAmount: 14_625_000,
      proofUrl: "https://private-bank.example/receipt/secret-99",
      status: "paid",
      paidAt: "2026-06-27T11:00:00.000Z",
      createdAt: now,
    });
  });

  afterEach(() => {
    ctx.close();
  });

  it("issues sequential MoU and idempotent Invoice documents inside transactions", async () => {
    const docMod = createDocumentModule({ db: ctx.db, now: () => FIXED_NOW });

    const mou1 = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_paid",
        docType: "mou",
        metadata: { signedByBrand: BRAND_ADMIN.name },
      })
    );
    expect(mou1.created).toBe(true);
    expect(mou1.document.docNumber).toBe("MOU/DF/2026/06/0001");
    expect(mou1.document.verifyHash).toMatch(/^df-mou-[0-9a-f]{8}$/);

    const inv1 = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_paid",
        docType: "invoice",
        idempotent: true,
        metadata: { issuedByFinance: FINANCE.name },
      })
    );
    expect(inv1.created).toBe(true);
    expect(inv1.document.docNumber).toBe("INV/DF/2026/06/0001");

    // Idempotent second call returns existing invoice without creating a duplicate
    const inv2 = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_paid",
        docType: "invoice",
        idempotent: true,
        metadata: { issuedByFinance: FINANCE.name },
      })
    );
    expect(inv2.created).toBe(false);
    expect(inv2.document.id).toBe(inv1.document.id);
  });

  it("resolves Public Verification Registry records with financial parity and without leaking private fields", async () => {
    const docMod = createDocumentModule({ db: ctx.db, now: () => FIXED_NOW });

    expect(await docMod.verifyByHash("df-mou-nonexistent")).toBeNull();

    const { document: invDoc } = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_paid",
        docType: "invoice",
        metadata: {},
      })
    );

    const verifiedInv = await docMod.verifyByHash(invDoc.verifyHash);
    expect(verifiedInv).not.toBeNull();
    if (!verifiedInv) return;

    expect(verifiedInv.docNumber).toBe("INV/DF/2026/06/0001");
    expect(verifiedInv.docTypeLabel).toBe("Official Payout Invoice");
    expect(verifiedInv.campaignDisplay).toBe(
      "Kinetix — Q2 Mechanical Keyboard Launch"
    );
    expect(verifiedInv.creatorDisplay).toBe("Raka Tech (Raka Media Studio)");
    expect(verifiedInv.isRejected).toBe(false);
    expect(verifiedInv.financials.isInvoice).toBe(true);
    expect(verifiedInv.financials.netAmount).toBe(14_625_000);
    expect(verifiedInv.financials.payoutStatusLabel).toBe("Paid");
    expect(verifiedInv.financials.paidAtFormatted).toBe("Jun 27, 2026");

    // Privacy check: proofUrl and passwordHash must never appear in the public record
    const serialized = JSON.stringify(verifiedInv);
    expect(serialized).not.toContain("private-bank.example");
    expect(serialized).not.toContain("secret-bcrypt-hash");

    // Rejected deal flags isRejected: true
    const { document: rejectedMou } = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_rejected",
        docType: "mou",
        metadata: {},
      })
    );
    const verifiedRejected = await docMod.verifyByHash(rejectedMou.verifyHash);
    expect(verifiedRejected?.isRejected).toBe(true);
    expect(verifiedRejected?.financials.isInvoice).toBe(false);
    expect(verifiedRejected?.financials.grossAmount).toBe(5_000_000);
  });

  it("enforces auth, Creator ownership, and Draft Privacy on renderPdf and produces a valid PDF binary", async () => {
    const docMod = createDocumentModule({ db: ctx.db, now: () => FIXED_NOW });

    const { document: mouDoc } = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_paid",
        docType: "mou",
        metadata: {},
      })
    );
    const { document: draftDoc } = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_draft",
        docType: "mou",
        metadata: {},
      })
    );

    // Unauthenticated -> UNAUTHORIZED
    expect(
      await docMod.renderPdf(null, mouDoc.id, {
        baseUrl: "http://localhost:3000",
      })
    ).toMatchObject({ ok: false, code: "UNAUTHORIZED" });

    // Missing document, non-owner creator, and draft-deal document all return identical NOT_FOUND messages
    expect(
      await docMod.renderPdf(BRAND_ADMIN, "doc_missing", {
        baseUrl: "http://localhost:3000",
      })
    ).toEqual({ ok: false, code: "NOT_FOUND", message: "Document not found" });

    // Other creator cannot download someone else's document -> NOT_FOUND
    expect(
      await docMod.renderPdf(OTHER_CREATOR, mouDoc.id, {
        baseUrl: "http://localhost:3000",
      })
    ).toEqual({ ok: false, code: "NOT_FOUND", message: "Document not found" });

    // Internal role cannot download document attached to a draft deal -> NOT_FOUND
    expect(
      await docMod.renderPdf(BRAND_ADMIN, draftDoc.id, {
        baseUrl: "http://localhost:3000",
      })
    ).toEqual({ ok: false, code: "NOT_FOUND", message: "Document not found" });

    // Public Verification Registry defensively hides any document tied to a draft deal
    expect(await docMod.verifyByHash(draftDoc.verifyHash)).toBeNull();

    // Authorized owning Creator receives a valid PDF binary
    const rendered = await docMod.renderPdf(CREATOR, mouDoc.id, {
      baseUrl: "http://localhost:3000/",
    });
    expect(rendered.ok).toBe(true);
    if (!rendered.ok) return;

    expect(rendered.data.filename).toBe("DealForge-MOU-DF-2026-001.pdf");
    expect(rendered.data.buffer.byteLength).toBeGreaterThan(1000);
    expect(
      Buffer.from(rendered.data.buffer.subarray(0, 5)).toString("utf8")
    ).toBe("%PDF-");
  });

  it("enforces (dealId, docType) uniqueness, monotonic MAX + 1 doc numbering after deletes, and SQLite FK cascades", async () => {
    const docMod = createDocumentModule({ db: ctx.db, now: () => FIXED_NOW });

    // Confirm @libsql/client enables PRAGMA foreign_keys = ON by default
    const bareClient = createClient({ url: ":memory:" });
    try {
      const fkRes = await bareClient.execute("PRAGMA foreign_keys");
      expect(Number(fkRes.rows[0]?.foreign_keys)).toBe(1);
    } finally {
      bareClient.close();
    }

    const mou1 = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_paid",
        docType: "mou",
        metadata: {},
      })
    );
    const mou2 = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_rejected",
        docType: "mou",
        metadata: {},
      })
    );
    expect(mou1.document.docNumber).toBe("MOU/DF/2026/06/0001");
    expect(mou2.document.docNumber).toBe("MOU/DF/2026/06/0002");

    // Non-idempotent duplicate (dealId, docType) is rejected by unique index
    await expect(
      ctx.db.transaction((tx) =>
        docMod.issueInTx(tx, {
          dealId: "deal_paid",
          docType: "mou",
          metadata: {},
        })
      )
    ).rejects.toThrow();

    // Deleting mou1 leaves COUNT(*) = 1, yet next issued MoU must allocate 0003 (MAX + 1)
    await ctx.db.delete(documents).where(eq(documents.id, mou1.document.id));
    const mou3 = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_draft",
        docType: "mou",
        metadata: {},
      })
    );
    expect(mou3.document.docNumber).toBe("MOU/DF/2026/06/0003");

    // Deleting a deal cascades to its documents via FK enforcement
    await ctx.db.delete(deals).where(eq(deals.id, "deal_rejected"));
    const remainingRejectedDocs = await ctx.db
      .select()
      .from(documents)
      .where(eq(documents.dealId, "deal_rejected"));
    expect(remainingRejectedDocs).toHaveLength(0);
  });

  it("renders verifiable Invoice PDFs for Finance and falls back to calculated 2.5% PPh with clean display formatting when payout/org/title are blank", async () => {
    const docMod = createDocumentModule({ db: ctx.db, now: () => FIXED_NOW });

    // Issue an Invoice on deal_paid (has paid payout) and verify Finance PDF rendering
    const { document: paidInv } = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_paid",
        docType: "invoice",
        metadata: {},
      })
    );
    const renderedInv = await docMod.renderPdf(FINANCE, paidInv.id, {
      baseUrl: "http://localhost:3000",
    });
    expect(renderedInv.ok).toBe(true);
    if (!renderedInv.ok) return;
    expect(renderedInv.data.filename).toBe("DealForge-INVOICE-DF-2026-001.pdf");
    expect(
      Buffer.from(renderedInv.data.buffer.subarray(0, 5)).toString("utf8")
    ).toBe("%PDF-");

    // Blank campaign title & blank creator organization must not emit dangling separators or empty parens
    await ctx.db
      .update(campaigns)
      .set({ title: "   " })
      .where(eq(campaigns.id, "cmp_1"));
    await ctx.db
      .update(users)
      .set({ organization: "   " })
      .where(eq(users.id, CREATOR.id));

    // Issue an Invoice on deal_rejected (no payouts row) -> falls back to calculated 2.5% PPh & "Invoiced"
    const { document: unpaidInv } = await ctx.db.transaction((tx) =>
      docMod.issueInTx(tx, {
        dealId: "deal_rejected",
        docType: "invoice",
        metadata: {},
      })
    );
    const verified = await docMod.verifyByHash(unpaidInv.verifyHash);
    expect(verified).not.toBeNull();
    if (!verified) return;

    expect(verified.campaignDisplay).toBe("Kinetix");
    expect(verified.creatorDisplay).toBe("Raka Tech");
    expect(verified.financials).toMatchObject({
      isInvoice: true,
      grossAmount: 5_000_000,
      taxAmount: 125_000,
      netAmount: 4_875_000,
      payoutStatusLabel: "Invoiced",
      paidAtFormatted: null,
      terbilang: "Empat juta delapan ratus tujuh puluh lima ribu Rupiah",
    });
  });
});
