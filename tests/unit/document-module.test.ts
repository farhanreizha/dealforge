import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDocumentModule, type DocumentActor } from "@/modules/documents";
import {
  campaigns,
  deals,
  deliverables,
  documents,
  payouts,
  users,
} from "@/server/db/schema";
import { createTestDb, type TestDbContext } from "../helpers/test-db";

const FIXED_NOW = new Date("2026-06-28T09:00:00.000Z");

const CREATOR: DocumentActor = {
  id: "usr_creator_1",
  name: "Raka Tech",
  role: "creator",
};

const OTHER_CREATOR: DocumentActor = {
  id: "usr_creator_2",
  name: "Sinta Lifestyle",
  role: "creator",
};

const BRAND_ADMIN: DocumentActor = {
  id: "usr_brand_1",
  name: "Nadia Brand",
  role: "brand_admin",
};

const FINANCE: DocumentActor = {
  id: "usr_finance_1",
  name: "Budi Finance",
  role: "finance",
};

describe("Document module (in-memory SQLite + PDF/QR)", () => {
  let ctx: TestDbContext;

  beforeEach(async () => {
    ctx = await createTestDb();
    const now = FIXED_NOW.toISOString();

    await ctx.db.insert(users).values([
      {
        id: CREATOR.id,
        name: CREATOR.name,
        email: "creator1@dealforge.dev",
        passwordHash: "secret-bcrypt-hash",
        role: CREATOR.role,
        organization: "Raka Media Studio",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: OTHER_CREATOR.id,
        name: OTHER_CREATOR.name,
        email: "creator2@dealforge.dev",
        passwordHash: "secret-bcrypt-hash",
        role: OTHER_CREATOR.role,
        organization: "Sinta Creative",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: BRAND_ADMIN.id,
        name: BRAND_ADMIN.name,
        email: "brand@dealforge.dev",
        passwordHash: "secret-bcrypt-hash",
        role: BRAND_ADMIN.role,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: FINANCE.id,
        name: FINANCE.name,
        email: "finance@dealforge.dev",
        passwordHash: "secret-bcrypt-hash",
        role: FINANCE.role,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await ctx.db.insert(campaigns).values({
      id: "cmp_1",
      brandAdminId: BRAND_ADMIN.id,
      brandName: "Kinetix",
      title: "Q2 Mechanical Keyboard Launch",
      category: "Tech",
      brief: "Dedicated review video.",
      totalBudget: 20_000_000,
      spentBudget: 15_000_000,
      status: "open",
      startDate: "2026-06-01",
      endDate: "2026-07-01",
      createdAt: now,
    });

    await ctx.db.insert(deals).values([
      {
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
      },
      {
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
      },
      {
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
      },
    ]);

    await ctx.db.insert(deliverables).values({
      id: "del_1",
      dealId: "deal_paid",
      type: "youtube_video",
      title: "Dedicated Review Video",
      description: "12-minute review",
      draftUrl: "https://drive.google.com/file/draft",
      liveUrl: "https://youtube.com/watch?v=live",
      status: "live_verified",
      dueDate: "2026-06-25",
      updatedAt: now,
    });

    await ctx.db.insert(payouts).values({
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
});
