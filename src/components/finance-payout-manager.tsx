"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Receipt,
  ShieldCheck,
  X,
} from "lucide-react";
import { DealStatusBadge } from "@/components/status-badge";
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
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [payModalDeal, setPayModalDeal] = useState<FinanceDealItem | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleIssueInvoice(deal: FinanceDealItem) {
    setBusyKey(`inv:${deal.id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/payouts/${deal.id}/issue-invoice`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        document?: { docNumber: string };
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to issue invoice");
        return;
      }
      setNotice(
        data.document
          ? `Verifiable Invoice ${data.document.docNumber} issued.`
          : "Invoice issued."
      );
      router.refresh();
    } catch {
      setError("Network error while issuing invoice");
    } finally {
      setBusyKey(null);
    }
  }

  function openPayModal(deal: FinanceDealItem) {
    setPayModalDeal(deal);
    setProofUrl(deal.payout?.proofUrl ?? "");
    setNotes("");
    setError(null);
  }

  async function handleConfirmPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payModalDeal) return;
    setBusyKey(`pay:${payModalDeal.id}`);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/payouts/${payModalDeal.id}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proofUrl,
          notes: notes.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: Record<string, string[]>;
      };
      if (!res.ok) {
        const firstDetail = data.details
          ? Object.values(data.details).flat()[0]
          : null;
        setError(firstDetail ?? data.error ?? "Failed to confirm payout");
        return;
      }
      setPayModalDeal(null);
      setNotice(`Payout confirmed for ${payModalDeal.code}. Deal marked Paid.`);
      router.refresh();
    } catch {
      setError("Network error while confirming payout");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Payout Queue & Verifiable Invoices ({deals.length})
          </h2>
          <p className="text-xs text-slate-500">
            Issue QR-verified PDF invoices, attach transfer receipts, and confirm payouts.
          </p>
        </div>
        <a
          href="/api/finance/export"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Export Excel Report (.xlsx)
        </a>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      <div className="mt-4 divide-y divide-slate-100">
        {deals.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No deals are currently queued for finance settlement.
          </p>
        ) : (
          deals.map((deal) => {
            const mou = deal.documents.find((d) => d.docType === "mou");
            const invoice = deal.documents.find((d) => d.docType === "invoice");

            return (
              <div
                key={deal.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">
                      {deal.code}
                    </span>
                    <DealStatusBadge status={deal.status} />
                    {deal.payout && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Payout: {deal.payout.status}
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-slate-900">{deal.title}</p>
                  <p className="text-xs text-slate-500">
                    Recipient: {deal.creatorName} ({deal.creatorOrganization}) ·{" "}
                    {deal.brandName}
                  </p>
                  <p className="text-xs text-slate-600">
                    Gross: {formatIDR(deal.grossAmount)} · PPh 2.5%:{" "}
                    {formatIDR(deal.taxAmount)} ·{" "}
                    <strong className="text-emerald-700">
                      Net: {formatIDR(deal.netAmount)}
                    </strong>
                  </p>
                  {deal.payout?.proofUrl && (
                    <a
                      href={deal.payout.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                    >
                      View Transfer Proof <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {mou && (
                    <a
                      href={`/api/documents/${mou.id}/pdf`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-500" />
                      MoU PDF
                    </a>
                  )}

                  {invoice ? (
                    <>
                      <a
                        href={`/api/documents/${invoice.id}/pdf`}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Invoice PDF
                      </a>
                      <Link
                        href={`/verify/${invoice.verifyHash}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verify QR
                      </Link>
                    </>
                  ) : (
                    deal.status === "ready_for_finance" && (
                      <button
                        type="button"
                        disabled={busyKey === `inv:${deal.id}`}
                        onClick={() => handleIssueInvoice(deal)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        {busyKey === `inv:${deal.id}`
                          ? "Issuing..."
                          : "Issue Invoice"}
                      </button>
                    )
                  )}

                  {deal.status === "ready_for_finance" && (
                    <button
                      type="button"
                      onClick={() => openPayModal(deal)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Paid
                    </button>
                  )}

                  <Link
                    href={`/deals/${deal.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Deal Room
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      {payModalDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {payModalDeal.code}
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  Confirm Payout Transfer
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPayModalDeal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
              <p>
                Recipient: <strong>{payModalDeal.creatorName}</strong>
              </p>
              <p className="mt-1">
                Net Transfer Amount:{" "}
                <strong className="text-emerald-700">
                  {formatIDR(payModalDeal.netAmount)}
                </strong>{" "}
                (after PPh 2.5%)
              </p>
            </div>

            <form onSubmit={handleConfirmPayment} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Transfer Receipt / Proof URL
                </label>
                <input
                  required
                  type="url"
                  placeholder="https://drive.google.com/file/d/transfer-receipt..."
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Settlement Note (optional)
                </label>
                <input
                  placeholder="e.g., BCA Transfer Ref #882910"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModalDeal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyKey === `pay:${payModalDeal.id}`}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busyKey === `pay:${payModalDeal.id}`
                    ? "Confirming..."
                    : "Mark Deal as Paid"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
