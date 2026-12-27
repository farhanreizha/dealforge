import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { DealStatusBadge } from "@/components/status-badge";
import { VerifyDocumentActions } from "@/components/verify-document-actions";
import { VerifyShellHeader } from "@/components/verify-shell-header";
import {
  formatCampaignDisplay,
  formatCreatorDisplay,
  formatVerificationDate,
  getDocumentTypeLabel,
  resolveVerificationFinancials,
} from "@/modules/documents/verification";
import { getDocumentByVerifyHash } from "@/server/services/dashboard-data";

const getVerifiedDocument = cache(getDocumentByVerifyHash);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ hash: string }>;
}): Promise<Metadata> {
  const { hash } = await params;
  const doc = await getVerifiedDocument(hash);

  if (!doc) {
    return {
      title: "Verification Record Not Found · DealForge Registry",
      description:
        "No matching DealForge sponsorship document was found for this verification hash.",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `Verify ${doc.docNumber} · DealForge Registry`,
    description: `Public authenticity record for ${getDocumentTypeLabel(doc.docType)} ${doc.docNumber}.`,
    robots: { index: false, follow: false },
  };
}

export default async function PublicDocumentVerifyPage({
  params,
}: {
  params: Promise<{ hash: string }>;
}) {
  const { hash } = await params;
  const doc = await getVerifiedDocument(hash);

  if (!doc || !doc.deal) {
    notFound();
  }

  const isRejected = doc.deal.status === "rejected";
  const docTypeLabel = getDocumentTypeLabel(doc.docType);
  const issuedAtFormatted = formatVerificationDate(doc.issuedAt);
  const campaignDisplay = formatCampaignDisplay(doc.deal.campaign);
  const creatorDisplay = formatCreatorDisplay(doc.deal.creator);
  const financials = resolveVerificationFinancials({
    docType: doc.docType,
    agreedAmount: doc.deal.agreedAmount,
    payout: doc.deal.payout,
  });

  return (
    <div className="min-h-screen bg-surface text-ink print:bg-white">
      <VerifyShellHeader />

      <main
        id="main-content"
        className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:px-0 print:py-0"
      >
        <div className="mb-4 hidden items-center justify-between border-b border-slate-300 pb-3 print:flex">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-400 font-display text-xs font-bold text-ink">
              DF
            </span>
            <span className="font-display text-sm font-bold text-ink">
              DealForge Public Verification Receipt
            </span>
          </div>
          <span className="font-mono text-xs tabular-nums text-ink-muted">
            {doc.docNumber}
          </span>
        </div>

        <article className="overflow-hidden rounded-2xl border border-border bg-surface-elevated print:rounded-none print:border-slate-300">
          {isRejected ? (
            <div className="border-b border-warning-border bg-warning-soft px-6 py-5 print:border-slate-300 print:bg-white">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-0.5 h-6 w-6 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                    Authentic Record — Deal Rejected
                  </h1>
                  <p className="mt-1.5 min-w-0 text-sm leading-relaxed text-ink-secondary">
                    This document matches verification hash{" "}
                    <code className="break-all font-mono font-semibold text-ink">
                      {doc.verifyHash}
                    </code>{" "}
                    in the DealForge Registry, but the underlying sponsorship
                    deal has been rejected and is no longer active.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-verified px-6 py-5 text-white print:border-b print:border-slate-300 print:bg-white print:text-ink">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 h-6 w-6 shrink-0 text-white print:text-verified"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl print:text-ink">
                    Authentic Document Verified
                  </h1>
                  <p className="mt-1.5 min-w-0 text-sm leading-relaxed text-verified-soft print:text-ink-secondary">
                    Recorded in the DealForge Registry and matched to
                    verification hash{" "}
                    <code className="break-all font-mono font-semibold text-white print:text-ink">
                      {doc.verifyHash}
                    </code>
                    .
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-subtle/50 px-6 py-3 print:hidden">
            <VerifyDocumentActions
              verifyHash={doc.verifyHash}
              docNumber={doc.docNumber}
            />
            <span className="text-xs font-medium text-ink-muted">
              Checked live against DealForge Registry
            </span>
          </div>

          <div className="divide-y divide-border px-6">
            <section className="py-5" aria-labelledby="section-document">
              <h2
                id="section-document"
                className="font-display text-sm font-semibold text-ink"
              >
                Document Details
              </h2>
              <dl className="mt-3 divide-y divide-border/70 text-sm">
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <dt className="shrink-0 text-ink-muted">Document Number</dt>
                  <dd className="break-all font-mono font-semibold tabular-nums text-ink sm:text-right">
                    {doc.docNumber}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <dt className="shrink-0 text-ink-muted">Document Type</dt>
                  <dd className="font-medium text-ink sm:text-right">
                    {docTypeLabel}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <dt className="shrink-0 text-ink-muted">Issued Date</dt>
                  <dd className="font-mono tabular-nums text-ink sm:text-right">
                    {issuedAtFormatted ? (
                      <time dateTime={doc.issuedAt}>{issuedAtFormatted}</time>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <dt className="shrink-0 text-ink-muted">Verification Hash</dt>
                  <dd className="break-all font-mono text-xs tabular-nums text-ink-secondary sm:text-right">
                    {doc.verifyHash}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="py-5" aria-labelledby="section-parties">
              <h2
                id="section-parties"
                className="font-display text-sm font-semibold text-ink"
              >
                Deal &amp; Parties
              </h2>
              <dl className="mt-3 divide-y divide-border/70 text-sm">
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <dt className="shrink-0 text-ink-muted">Deal Code</dt>
                  <dd className="font-mono font-medium tabular-nums text-ink sm:text-right">
                    {doc.deal.code}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <dt className="shrink-0 text-ink-muted">Deal Title</dt>
                  <dd className="min-w-0 break-words font-medium text-ink sm:text-right">
                    {doc.deal.title}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <dt className="shrink-0 text-ink-muted">Brand &amp; Campaign</dt>
                  <dd className="min-w-0 break-words font-medium text-ink sm:text-right">
                    {campaignDisplay}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <dt className="shrink-0 text-ink-muted">Creator</dt>
                  <dd className="min-w-0 break-words font-medium text-ink sm:text-right">
                    {creatorDisplay}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="py-5" aria-labelledby="section-financials">
              <h2
                id="section-financials"
                className="font-display text-sm font-semibold text-ink"
              >
                Financial Summary
              </h2>
              <dl className="mt-3 divide-y divide-border/70 text-sm">
                {financials.isInvoice ? (
                  <>
                    <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                      <dt className="shrink-0 text-ink-muted">
                        Gross Sponsorship Value
                      </dt>
                      <dd className="font-mono tabular-nums text-ink sm:text-right">
                        {financials.grossFormatted}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                      <dt className="shrink-0 text-ink-muted">
                        Withholding Tax (PPh 2.5%)
                      </dt>
                      <dd className="font-mono tabular-nums text-ink-secondary sm:text-right">
                        − {financials.taxFormatted}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                      <dt className="shrink-0 font-medium text-ink">
                        {financials.primaryAmountLabel}
                      </dt>
                      <dd className="min-w-0 sm:text-right">
                        <p className="font-mono text-base font-bold tabular-nums text-ink">
                          {financials.primaryFormatted}
                        </p>
                        <p className="mt-1 text-xs text-ink-muted">
                          {financials.terbilangLabel}:{" "}
                          <span lang="id" className="italic text-ink-secondary">
                            {financials.terbilang}
                          </span>
                        </p>
                      </dd>
                    </div>
                    <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                      <dt className="shrink-0 text-ink-muted">Payout Status</dt>
                      <dd className="font-medium text-ink sm:text-right">
                        <span>{financials.payoutStatusLabel}</span>
                        {financials.paidAtFormatted && financials.paidAtIso ? (
                          <span className="ml-1.5 font-mono text-xs font-normal tabular-nums text-ink-muted">
                            (Paid{" "}
                            <time dateTime={financials.paidAtIso}>
                              {financials.paidAtFormatted}
                            </time>
                            )
                          </span>
                        ) : null}
                      </dd>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    <dt className="shrink-0 font-medium text-ink">
                      {financials.primaryAmountLabel}
                    </dt>
                    <dd className="min-w-0 sm:text-right">
                      <p className="font-mono text-base font-bold tabular-nums text-ink">
                        {financials.primaryFormatted}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        {financials.terbilangLabel}:{" "}
                        <span lang="id" className="italic text-ink-secondary">
                          {financials.terbilang}
                        </span>
                      </p>
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="py-5" aria-labelledby="section-status">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <h2
                  id="section-status"
                  className="font-display text-sm font-semibold text-ink"
                >
                  Current Deal Status
                </h2>
                <DealStatusBadge status={doc.deal.status} />
              </div>
            </section>
          </div>

          <div className="border-t border-border bg-surface-subtle/60 px-6 py-4 text-xs leading-relaxed text-ink-secondary print:border-slate-300 print:bg-white">
            <p>
              <strong className="font-semibold text-ink">
                How to verify your PDF copy:
              </strong>{" "}
              Confirm that the Document Number, Issued Date, Parties, and{" "}
              {financials.isInvoice
                ? "Net Payout amount"
                : "Agreed Sponsorship Value"}{" "}
              shown above match your PDF exactly. If any value differs, treat
              the PDF as unverified and contact the issuing brand or agency
              directly.
            </p>
          </div>
        </article>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted print:hidden">
          <span>DealForge Public Verification Registry</span>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-lg px-2 py-2 font-medium text-accent transition-colors hover:text-accent-hover"
          >
            Open 4-Role Demo
          </Link>
        </footer>
      </main>
    </div>
  );
}
