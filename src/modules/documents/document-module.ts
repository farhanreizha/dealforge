import crypto from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { canViewDeal } from "@/modules/deals/visibility";
import {
  generateDocumentNumber,
  generateVerifyHash,
} from "@/modules/documents/numbering";
import {
  formatCampaignDisplay,
  formatCreatorDisplay,
  formatVerificationDate,
  getDocumentTypeLabel,
  resolveVerificationFinancials,
  type VerificationFinancials,
  type VerificationPayoutInput,
} from "@/modules/documents/verification";
import type { SessionUser } from "@/server/auth/session";
import type { DealForgeDb } from "@/server/db";
import {
  campaigns,
  deals,
  deliverables,
  documents,
  payouts,
  users,
  type DealStatus,
  type DocumentType,
} from "@/server/db/schema";
import { generateVerifiablePdfBuffer } from "@/server/services/pdf-generator";

export type DocumentRecord = typeof documents.$inferSelect;
export type DocumentTx = Parameters<Parameters<DealForgeDb["transaction"]>[0]>[0];

/**
 * Minimal caller identity required by the Document module.
 * SessionUser is structurally assignable without conversion.
 */
export type DocumentActor = Pick<SessionUser, "id" | "name" | "role">;

export type DocumentErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT";

export interface DocumentError {
  ok: false;
  code: DocumentErrorCode;
  message: string;
  details?: Record<string, string[] | undefined>;
}

export interface DocumentOk<T> {
  ok: true;
  data: T;
}

export type DocumentResult<T> = DocumentOk<T> | DocumentError;

export interface IssueDocumentInTxInput {
  dealId: string;
  docType: DocumentType;
  metadata: Record<string, unknown>;
  /** When true, returns the existing document of the same docType for this deal instead of inserting a duplicate. */
  idempotent?: boolean;
  /** Optional explicit timestamp; defaults to now(). */
  issuedAt?: Date;
}

export interface IssueDocumentResult {
  document: DocumentRecord;
  created: boolean;
}

export interface VerifiedDocumentRecord {
  id: string;
  dealId: string;
  docType: DocumentType;
  docNumber: string;
  verifyHash: string;
  issuedAt: string;
  docTypeLabel: string;
  issuedAtFormatted: string | null;
  campaignDisplay: string;
  creatorDisplay: string;
  isRejected: boolean;
  financials: VerificationFinancials;
  deal: {
    id: string;
    code: string;
    title: string;
    agreedAmount: number;
    status: DealStatus;
    campaign: { brandName: string; title: string } | null;
    creator: { name: string; organization: string } | null;
    payout: VerificationPayoutInput | null;
  };
}

export type RenderDocumentPdfResult = DocumentResult<{
  buffer: Uint8Array;
  filename: string;
  document: DocumentRecord;
}>;

export interface DocumentModuleDeps {
  db: DealForgeDb;
  /** Optional clock for deterministic timestamps and document numbers in tests. */
  now?: () => Date;
}

export interface DocumentModule {
  /**
   * Issue a sequential Verifiable Document (MoU or Invoice) inside a caller's Drizzle transaction.
   */
  issueInTx(
    tx: DocumentTx,
    input: IssueDocumentInTxInput
  ): Promise<IssueDocumentResult>;

  /**
   * Public Verification Registry lookup by verifyHash.
   * Returns a privacy-scoped, ready-to-render record (excluding proofUrl and internal user fields)
   * or null if not found.
   */
  verifyByHash(verifyHash: string): Promise<VerifiedDocumentRecord | null>;

  /**
   * Authorize the viewer against Deal visibility rules, load only the scoped records needed,
   * and render the verifiable PDF with embedded QR code.
   */
  renderPdf(
    actor: DocumentActor | null,
    documentId: string,
    options: { baseUrl: string }
  ): Promise<RenderDocumentPdfResult>;
}

function fail(
  code: DocumentErrorCode,
  message: string,
  details?: Record<string, string[] | undefined>
): DocumentError {
  return details ? { ok: false, code, message, details } : { ok: false, code, message };
}

/**
 * Shared transactional document issuance helper used by Deal (MoU) and Finance (Invoice) modules.
 */
export async function issueDocumentInTx(
  tx: DocumentTx,
  input: IssueDocumentInTxInput
): Promise<IssueDocumentResult> {
  if (input.idempotent) {
    const [existing] = await tx
      .select()
      .from(documents)
      .where(
        and(
          eq(documents.dealId, input.dealId),
          eq(documents.docType, input.docType)
        )
      )
      .limit(1);

    if (existing) {
      return { document: existing, created: false };
    }
  }

  const issuedDate = input.issuedAt ?? new Date();
  const issuedIso = issuedDate.toISOString();

  const [countRow] = await tx
    .select({ count: sql<number>`count(*)` })
    .from(documents)
    .where(eq(documents.docType, input.docType));
  const nextSeq = Number(countRow?.count ?? 0) + 1;

  const docNumber = generateDocumentNumber(input.docType, nextSeq, issuedDate);
  const verifyHash = generateVerifyHash(input.docType);

  const [createdDoc] = await tx
    .insert(documents)
    .values({
      id: `doc_${crypto.randomUUID().slice(0, 8)}`,
      dealId: input.dealId,
      docType: input.docType,
      docNumber,
      verifyHash,
      metadataJson: JSON.stringify(input.metadata),
      issuedAt: issuedIso,
    })
    .returning();

  return { document: createdDoc, created: true };
}

export function createDocumentModule(deps: DocumentModuleDeps): DocumentModule {
  const { db } = deps;
  const getNow = deps.now ?? (() => new Date());

  return {
    async issueInTx(tx, input) {
      return issueDocumentInTx(tx, {
        ...input,
        issuedAt: input.issuedAt ?? getNow(),
      });
    },

    async verifyByHash(verifyHash) {
      const [doc] = await db
        .select({
          id: documents.id,
          dealId: documents.dealId,
          docType: documents.docType,
          docNumber: documents.docNumber,
          verifyHash: documents.verifyHash,
          issuedAt: documents.issuedAt,
        })
        .from(documents)
        .where(eq(documents.verifyHash, verifyHash))
        .limit(1);
      if (!doc) return null;

      const [deal] = await db
        .select({
          id: deals.id,
          code: deals.code,
          title: deals.title,
          agreedAmount: deals.agreedAmount,
          status: deals.status,
          campaignId: deals.campaignId,
          creatorId: deals.creatorId,
        })
        .from(deals)
        .where(eq(deals.id, doc.dealId))
        .limit(1);
      if (!deal || deal.status === "draft") return null;

      const [[campaign], [creator], [payout]] = await Promise.all([
        db
          .select({
            brandName: campaigns.brandName,
            title: campaigns.title,
          })
          .from(campaigns)
          .where(eq(campaigns.id, deal.campaignId))
          .limit(1),
        db
          .select({
            name: users.name,
            organization: users.organization,
          })
          .from(users)
          .where(eq(users.id, deal.creatorId))
          .limit(1),
        db
          .select({
            grossAmount: payouts.grossAmount,
            taxAmount: payouts.taxAmount,
            netAmount: payouts.netAmount,
            status: payouts.status,
            paidAt: payouts.paidAt,
          })
          .from(payouts)
          .where(eq(payouts.dealId, deal.id))
          .limit(1),
      ]);

      const resolvedCampaign = campaign ?? null;
      const resolvedCreator = creator ?? null;
      const resolvedPayout = payout ?? null;

      return {
        ...doc,
        docTypeLabel: getDocumentTypeLabel(doc.docType),
        issuedAtFormatted: formatVerificationDate(doc.issuedAt),
        campaignDisplay: formatCampaignDisplay(resolvedCampaign),
        creatorDisplay: formatCreatorDisplay(resolvedCreator),
        isRejected: deal.status === "rejected",
        financials: resolveVerificationFinancials({
          docType: doc.docType,
          agreedAmount: deal.agreedAmount,
          payout: resolvedPayout,
        }),
        deal: {
          id: deal.id,
          code: deal.code,
          title: deal.title,
          agreedAmount: deal.agreedAmount,
          status: deal.status,
          campaign: resolvedCampaign,
          creator: resolvedCreator,
          payout: resolvedPayout,
        },
      };
    },

    async renderPdf(actor, documentId, options) {
      if (!actor) {
        return fail("UNAUTHORIZED", "Unauthorized");
      }

      const [doc] = await db
        .select()
        .from(documents)
        .where(eq(documents.id, documentId))
        .limit(1);

      if (!doc) {
        return fail("NOT_FOUND", "Document not found");
      }

      const [deal] = await db
        .select()
        .from(deals)
        .where(eq(deals.id, doc.dealId))
        .limit(1);

      if (!deal || !canViewDeal(deal, actor)) {
        return fail("NOT_FOUND", "Document not found");
      }

      const [[campaign], [creator], dealDeliverables, [payout]] =
        await Promise.all([
          db
            .select({
              brandName: campaigns.brandName,
              title: campaigns.title,
            })
            .from(campaigns)
            .where(eq(campaigns.id, deal.campaignId))
            .limit(1),
          db
            .select({
              name: users.name,
              organization: users.organization,
            })
            .from(users)
            .where(eq(users.id, deal.creatorId))
            .limit(1),
          db
            .select({
              title: deliverables.title,
              type: deliverables.type,
              dueDate: deliverables.dueDate,
              status: deliverables.status,
            })
            .from(deliverables)
            .where(eq(deliverables.dealId, deal.id)),
          db
            .select({
              grossAmount: payouts.grossAmount,
              taxAmount: payouts.taxAmount,
              netAmount: payouts.netAmount,
              status: payouts.status,
              paidAt: payouts.paidAt,
              proofUrl: payouts.proofUrl,
            })
            .from(payouts)
            .where(eq(payouts.dealId, deal.id))
            .limit(1),
        ]);

      const normalizedBaseUrl = options.baseUrl.replace(/\/$/, "");
      const verifyUrl = `${normalizedBaseUrl}/verify/${doc.verifyHash}`;

      const pdfBuffer = await generateVerifiablePdfBuffer({
        docType: doc.docType,
        docNumber: doc.docNumber,
        verifyHash: doc.verifyHash,
        issuedAt: doc.issuedAt,
        verifyUrl,
        dealCode: deal.code,
        dealTitle: deal.title,
        dealStatus: deal.status,
        brandName: campaign?.brandName ?? "Brand",
        campaignTitle: campaign?.title ?? "Campaign",
        creatorName: creator?.name ?? "Creator",
        creatorOrganization: creator?.organization ?? "Independent",
        agreedAmount: deal.agreedAmount,
        deliverables: dealDeliverables,
        payoutStatus: payout?.status ?? null,
        paidAt: payout?.paidAt ?? null,
        proofUrl: payout?.proofUrl ?? null,
        payoutAmounts: payout
          ? {
              grossAmount: payout.grossAmount,
              taxAmount: payout.taxAmount,
              netAmount: payout.netAmount,
            }
          : null,
      });

      const filename = `DealForge-${doc.docType.toUpperCase()}-${deal.code}.pdf`;

      return {
        ok: true,
        data: {
          buffer: new Uint8Array(pdfBuffer),
          filename,
          document: doc,
        },
      };
    },
  };
}
