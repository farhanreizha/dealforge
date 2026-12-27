import { formatIDR, terbilangIDR } from "@/lib/format";
import { calculatePayout } from "@/modules/deals/state-machine";
import type { DocumentType, PayoutStatus } from "@/server/db/schema";

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  mou: "Memorandum of Understanding (MoU)",
  invoice: "Official Payout Invoice",
};

const PAYOUT_STATUS_LABELS: Record<PayoutStatus, string> = {
  pending: "Pending",
  invoiced: "Invoiced",
  paid: "Paid",
};

export function getDocumentTypeLabel(docType: DocumentType): string {
  return DOCUMENT_TYPE_LABELS[docType];
}

export function getPayoutStatusLabel(status: PayoutStatus): string {
  return PAYOUT_STATUS_LABELS[status];
}

export function formatCampaignDisplay(
  campaign: { brandName?: string | null; title?: string | null } | null
): string {
  if (!campaign) return "—";
  const parts = [campaign.brandName?.trim(), campaign.title?.trim()].filter(
    (part): part is string => Boolean(part)
  );
  return parts.length > 0 ? parts.join(" — ") : "—";
}

export function formatCreatorDisplay(
  creator: { name?: string | null; organization?: string | null } | null
): string {
  if (!creator) return "—";
  const name = creator.name?.trim() ?? "";
  const org = creator.organization?.trim() ?? "";
  if (name && org) return `${name} (${org})`;
  if (name) return name;
  if (org) return org;
  return "—";
}

export function formatVerificationDate(
  iso: string | null | undefined
): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export interface VerificationPayoutInput {
  grossAmount: number;
  taxAmount: number;
  netAmount: number;
  status: PayoutStatus;
  paidAt: string | null;
}

export interface VerificationFinancials {
  isInvoice: boolean;
  grossAmount: number;
  grossFormatted: string;
  taxAmount: number | null;
  taxFormatted: string | null;
  netAmount: number | null;
  netFormatted: string | null;
  primaryAmountLabel: string;
  primaryFormatted: string;
  terbilang: string;
  terbilangLabel: string;
  payoutStatusLabel: string | null;
  paidAtIso: string | null;
  paidAtFormatted: string | null;
}

export function resolveVerificationFinancials(input: {
  docType: DocumentType;
  agreedAmount: number;
  payout: VerificationPayoutInput | null;
}): VerificationFinancials {
  if (input.docType === "invoice") {
    const fallback = calculatePayout(input.agreedAmount);
    const grossAmount = input.payout?.grossAmount ?? fallback.grossAmount;
    const taxAmount = input.payout?.taxAmount ?? fallback.taxAmount;
    const netAmount = input.payout?.netAmount ?? fallback.netAmount;

    return {
      isInvoice: true,
      grossAmount,
      grossFormatted: formatIDR(grossAmount),
      taxAmount,
      taxFormatted: formatIDR(taxAmount),
      netAmount,
      netFormatted: formatIDR(netAmount),
      primaryAmountLabel: "Net Payout Receivable",
      primaryFormatted: formatIDR(netAmount),
      terbilang: terbilangIDR(netAmount),
      terbilangLabel: "Indonesian legal wording (Net Terbilang)",
      payoutStatusLabel: input.payout
        ? getPayoutStatusLabel(input.payout.status)
        : "Invoiced",
      paidAtIso: input.payout?.paidAt ?? null,
      paidAtFormatted: formatVerificationDate(input.payout?.paidAt),
    };
  }

  return {
    isInvoice: false,
    grossAmount: input.agreedAmount,
    grossFormatted: formatIDR(input.agreedAmount),
    taxAmount: null,
    taxFormatted: null,
    netAmount: null,
    netFormatted: null,
    primaryAmountLabel: "Agreed Sponsorship Value",
    primaryFormatted: formatIDR(input.agreedAmount),
    terbilang: terbilangIDR(input.agreedAmount),
    terbilangLabel: "Indonesian legal wording (Terbilang)",
    payoutStatusLabel: null,
    paidAtIso: null,
    paidAtFormatted: null,
  };
}
