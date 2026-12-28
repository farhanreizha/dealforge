"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import {
  AlertBanner,
  Button,
  DealStatusBadge,
  EmptyState,
  ExternalLink,
  FormField,
  Input,
  ModalDialog,
  PayoutStatusBadge,
  SectionHeader,
  SurfaceCard,
} from "@/components/ui";
import {
  useConfirmPayoutMutation,
  useIssueInvoiceMutation,
} from "@/hooks/use-finance-mutations";
import { extractErrorMessage, extractFieldErrors } from "@/lib/client-api";
import { formatIDR } from "@/lib/format";
import type { DealStatus, DocumentType, PayoutStatus } from "@/server/db/schema";

export interface FinanceDealItem {
  id: string;
  code: string;
  title: string;
  status: DealStatus;
  agreedAmount: number;
  creatorName: string;
  creatorOrganization: string;
  brandName: string;
  grossAmount: number;
  taxAmount: number;
  netAmount: number;
  payout: {
    status: PayoutStatus;
    proofUrl: string | null;
    paidAt: string | null;
  } | null;
  documents: Array<{
    id: string;
    docType: DocumentType;
    docNumber: string;
    verifyHash: string;
  }>;
}

interface Props {
  deals: FinanceDealItem[];
}

export function FinancePayoutManager({ deals }: Props) {
  const router = useRouter();
  const issueInvoiceMutation = useIssueInvoiceMutation();
  const confirmPayoutMutation = useConfirmPayoutMutation();

  const [payModalDeal, setPayModalDeal] = useState<FinanceDealItem | null>(
    null
  );
  const [proofUrl, setProofUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [pageError, setPageError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalFieldErrors, setModalFieldErrors] = useState<
    Record<string, string>
  >({});
  const [notice, setNotice] = useState<string | null>(null);

  async function handleIssueInvoice(deal: FinanceDealItem) {
    setPageError(null);
    setNotice(null);
    try {
      const data = await issueInvoiceMutation.mutateAsync(deal.id);
      setNotice(`Verifiable Invoice ${data.document.docNumber} issued.`);
      router.refresh();
    } catch (err) {
      setPageError(extractErrorMessage(err, "Failed to issue invoice."));
    }
  }

  function openPayModal(deal: FinanceDealItem) {
    setPayModalDeal(deal);
    setProofUrl(deal.payout?.proofUrl ?? "");
    setNotes("");
    setModalError(null);
    setModalFieldErrors({});
  }

  async function handleConfirmPayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!payModalDeal) return;
    setModalError(null);
    setModalFieldErrors({});
    setNotice(null);

    try {
      await confirmPayoutMutation.mutateAsync({
        dealId: payModalDeal.id,
        proofUrl,
        notes,
      });
      const code = payModalDeal.code;
      setPayModalDeal(null);
      setNotice(`Payout confirmed for ${code}. Deal marked Paid.`);
      router.refresh();
    } catch (err) {
      setModalError(extractErrorMessage(err, "Failed to confirm payout."));
      setModalFieldErrors(extractFieldErrors(err));
    }
  }

  const issuingDealId = issueInvoiceMutation.isPending
    ? issueInvoiceMutation.variables ?? null
    : null;

  return (
    <SurfaceCard className="space-y-4">
      <SectionHeader
        title={`Payout Queue & Verifiable Invoices (${deals.length})`}
        subtitle="Issue QR-verified PDF invoices, attach transfer receipts, and confirm payouts."
        action={
          <a
            href="/api/finance/export"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-verified px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
          >
            <FileSpreadsheet aria-hidden="true" className="h-4 w-4" />
            Export Excel Report (.xlsx)
          </a>
        }
      />

      {pageError && <AlertBanner tone="danger">{pageError}</AlertBanner>}
      {notice && <AlertBanner tone="verified">{notice}</AlertBanner>}

      <div className="divide-y divide-border">
        {deals.length === 0 ? (
          <EmptyState
            title="No deals queued for finance settlement"
            description="Deals enter this queue automatically once every deliverable is marked Live Verified."
          />
        ) : (
          deals.map((deal) => {
            const mou = deal.documents.find((d) => d.docType === "mou");
            const invoice = deal.documents.find((d) => d.docType === "invoice");

            return (
              <div
                key={deal.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-2 last:pb-1"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-ink-muted">
                      {deal.code}
                    </span>
                    <DealStatusBadge status={deal.status} />
                    {deal.payout && (
                      <PayoutStatusBadge status={deal.payout.status} />
                    )}
                  </div>
                  <p className="font-display font-semibold text-ink">
                    {deal.title}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Recipient: {deal.creatorName} ({deal.creatorOrganization}) ·{" "}
                    {deal.brandName}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-ink-secondary">
                    Gross: {formatIDR(deal.grossAmount)} · PPh 2.5%:{" "}
                    {formatIDR(deal.taxAmount)} ·{" "}
                    <strong className="text-verified">
                      Net: {formatIDR(deal.netAmount)}
                    </strong>
                  </p>
                  <ExternalLink href={deal.payout?.proofUrl}>
                    View Transfer Proof
                  </ExternalLink>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {mou && (
                    <a
                      href={`/api/documents/${mou.id}/pdf`}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-border-strong hover:text-ink"
                    >
                      <Download
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-ink-muted"
                      />
                      MoU PDF
                    </a>
                  )}

                  {invoice ? (
                    <>
                      <a
                        href={`/api/documents/${invoice.id}/pdf`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-accent/25 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent transition hover:opacity-90"
                      >
                        <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                        Invoice PDF
                      </a>
                      <Link
                        href={`/verify/${invoice.verifyHash}`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-verified-border bg-verified-soft px-3 py-1.5 text-xs font-semibold text-verified transition hover:opacity-90"
                      >
                        <ShieldCheck
                          aria-hidden="true"
                          className="h-3.5 w-3.5"
                        />
                        Verify QR
                      </Link>
                    </>
                  ) : (
                    deal.status === "ready_for_finance" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={issuingDealId === deal.id}
                        loadingText="Issuing..."
                        onClick={() => void handleIssueInvoice(deal)}
                      >
                        <Receipt aria-hidden="true" className="h-3.5 w-3.5" />
                        Issue Invoice
                      </Button>
                    )
                  )}

                  {deal.status === "ready_for_finance" && (
                    <Button
                      variant="verified"
                      size="sm"
                      onClick={() => openPayModal(deal)}
                    >
                      <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                      Confirm Paid
                    </Button>
                  )}

                  <Link
                    href={`/deals/${deal.id}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-band-ink px-3 py-1.5 text-xs font-semibold text-band-ink-foreground transition hover:opacity-90"
                  >
                    Deal Room
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ModalDialog
        open={Boolean(payModalDeal)}
        onClose={() => setPayModalDeal(null)}
        disableClose={confirmPayoutMutation.isPending}
        eyebrow={payModalDeal?.code}
        title="Confirm Payout Transfer"
        closeLabel="Close payout confirmation dialog"
        maxWidthClass="max-w-md"
      >
        {payModalDeal && (
          <div className="space-y-4">
            <div className="rounded-xl border border-verified-border bg-verified-soft p-3.5 text-xs text-ink">
              <p>
                Recipient: <strong>{payModalDeal.creatorName}</strong>
              </p>
              <p className="mt-1">
                Net Transfer Amount:{" "}
                <strong className="font-mono tabular-nums text-verified">
                  {formatIDR(payModalDeal.netAmount)}
                </strong>{" "}
                (after PPh 2.5%)
              </p>
            </div>

            {modalError && (
              <AlertBanner tone="danger">{modalError}</AlertBanner>
            )}

            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <FormField
                id="payout-proof-url"
                label="Transfer Receipt / Proof URL"
                required
                error={modalFieldErrors.proofUrl}
              >
                <Input
                  id="payout-proof-url"
                  required
                  type="url"
                  hasError={Boolean(modalFieldErrors.proofUrl)}
                  placeholder="https://drive.google.com/file/d/transfer-receipt..."
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                />
              </FormField>

              <FormField
                id="payout-notes"
                label="Settlement Note (optional)"
                error={modalFieldErrors.notes}
              >
                <Input
                  id="payout-notes"
                  hasError={Boolean(modalFieldErrors.notes)}
                  placeholder="e.g., BCA Transfer Ref #882910"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </FormField>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button
                  variant="secondary"
                  disabled={confirmPayoutMutation.isPending}
                  onClick={() => setPayModalDeal(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="verified"
                  loading={confirmPayoutMutation.isPending}
                  loadingText="Confirming..."
                >
                  Mark Deal as Paid
                </Button>
              </div>
            </form>
          </div>
        )}
      </ModalDialog>
    </SurfaceCard>
  );
}
