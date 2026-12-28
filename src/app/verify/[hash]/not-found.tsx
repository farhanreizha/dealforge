import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui";
import { VerifyShellHeader } from "@/components/verify-shell-header";

export default function VerifyDocumentNotFound() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <VerifyShellHeader />

      <main id="main-content" className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <article className="overflow-hidden rounded-2xl border border-border bg-surface-elevated">
          <div className="border-b border-warning-border bg-warning-soft px-6 py-5">
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-6 w-6 shrink-0 text-warning"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                  Verification Record Not Found
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  No sponsorship MoU or payout invoice in the DealForge Registry
                  matches this verification link.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 px-6 py-6 text-sm leading-relaxed text-ink-secondary">
            <p className="font-medium text-ink">
              This usually happens for one of three reasons:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                The verification hash in the URL was mistyped or truncated.
              </li>
              <li>
                The QR code or document copy was altered after issuance.
              </li>
              <li>
                The referenced deal has not yet had an official MoU or Invoice
                issued.
              </li>
            </ul>
            <p>
              Double-check the verification hash printed in the footer of the
              PDF, or request an official copy directly from the issuing brand
              or agency.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Return to DealForge
              </Link>
              <Link
                href="/login"
                className={buttonVariants({ variant: "secondary", size: "md" })}
              >
                Open 4-Role Demo
              </Link>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
