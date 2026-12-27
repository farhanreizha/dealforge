import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { DEMO_VERIFY_HASH, DEMO_VERIFY_PATH } from "@/lib/demo-constants";
import { formatIDR } from "@/lib/format";

const WORKFLOW_STAGES = [
  {
    role: "Creator",
    account: "Raka Pratama · Raka Tech Studio",
    transition: "Draft -> Submitted",
    action:
      "Syncs YouTube Media Kit metrics into an immutable pitch snapshot, uploads content drafts, resolves timestamped feedback, and submits live URLs.",
  },
  {
    role: "Campaign Manager",
    account: "Nadia Kusuma · NovaPulse Agency",
    transition: "In Review -> Live Verified",
    action:
      "Reviews creator pitches, defines deliverables, pins timestamped revision notes to video drafts, and verifies live publication before payout.",
  },
  {
    role: "Brand Admin",
    account: "Dimas Wijaya · KopiKinetik Indonesia",
    transition: "Submitted -> Active + Auto-MoU",
    action:
      "Manages campaign budgets and periods, approves final deal terms, and locks deals—automatically issuing a numbered MoU PDF with a public QR hash.",
  },
  {
    role: "Finance",
    account: "Sinta Maharani · KopiKinetik Finance",
    transition: "Ready for Finance -> Paid",
    action:
      "Receives deals only after every deliverable is live-verified, issues QR-verifiable invoices with 2.5% PPh calculation, records transfer proof, and exports Excel reports.",
  },
] as const;

export default function HomePage() {
  const sampleDealGross = 24_500_000;
  const samplePayoutGross = 18_000_000;
  const samplePayoutTax = 450_000;
  const samplePayoutNet = 17_550_000;

  return (
    <div className="min-h-screen bg-surface text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-accent-foreground"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-20 border-b border-border bg-surface-elevated/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-lg font-bold text-ink"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-sm font-bold text-accent-foreground"
            >
              DF
            </span>
            <span className="text-lg tracking-tight">DealForge</span>
          </Link>

          <nav
            aria-label="Primary"
            className="flex flex-wrap items-center gap-2 sm:gap-3"
          >
            <Link
              href={DEMO_VERIFY_PATH}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-verified" />
              <span>Verify Sample MoU</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              <span>Open 4-Role Demo</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content">
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:pb-24 lg:pt-20">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="max-w-xl">
              <h1 className="text-balance text-4xl font-bold leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl">
                One deal room from creator pitch to verified payout.
              </h1>
              <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-ink-secondary sm:text-lg">
                DealForge replaces scattered DMs, brief docs, video folders, and invoice
                spreadsheets with a 4-role sponsorship state machine: immutable Media Kit
                snapshots, timestamped draft revisions, QR-verifiable MoU and Invoice PDFs,
                and milestone-gated IDR payouts.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  <span>Try 1-Click 4-Role Demo</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link
                  href={DEMO_VERIFY_PATH}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface-elevated px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle"
                >
                  <ShieldCheck aria-hidden="true" className="h-4 w-4 text-verified" />
                  <span>Inspect Public QR Verification</span>
                </Link>
              </div>

              <dl className="mt-10 grid grid-cols-1 gap-4 border-t border-border pt-6 sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Access Control</dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    4 RBAC Roles + Draft Privacy
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Legal & Tax Engine</dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    PDF MoU/Invoice · IDR · PPh 2.5%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Verification</dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    Public QR Registry (No Login)
                  </dd>
                </div>
              </dl>
            </div>

            <aside
              aria-label="Seeded Deal Room specimen"
              className="overflow-hidden rounded-2xl border border-border bg-surface-elevated"
            >
              <div className="divide-y divide-border px-5 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-2 py-5">
                  <div>
                    <p className="font-mono text-xs font-semibold text-ink-muted">
                      SEEDED DEMO RECORD · DF-2026-0001
                    </p>
                    <h2 className="mt-1 text-base font-bold text-ink">
                      Deep Work Routine + Cold Brew Integration
                    </h2>
                    <p className="text-xs text-ink-muted">
                      KopiKinetik Indonesia × Raka Pratama (@rakatechstudio)
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="inline-flex items-center rounded-full border border-verified-border bg-verified-soft px-2.5 py-0.5 text-xs font-semibold text-verified">
                      Active Deal
                    </span>
                    <p className="mt-1.5 font-mono text-sm font-bold tabular-nums text-ink">
                      {formatIDR(sampleDealGross)}
                    </p>
                  </div>
                </div>

                <div className="py-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      Immutable Media Kit Snapshot
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      Captured at pitch
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <dt className="text-ink-muted">Subscribers</dt>
                      <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                        184.5K
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Avg. Views</dt>
                      <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                        42.8K
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Engagement</dt>
                      <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                        6.4%
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      Timestamped Deliverable Revisions
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-warning-border bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning">
                      <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                      1 Open · 1 Resolved
                    </span>
                  </div>
                  <ul className="mt-3 divide-y divide-border/70 text-xs">
                    <li className="flex items-start gap-2.5 py-2.5 first:pt-0">
                      <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-xs font-semibold text-accent">
                        01:18
                      </span>
                      <span className="max-w-[54ch] leading-relaxed text-ink-secondary">
                        Lift exposure on the Cold Brew bottle label or hold the shot 2 seconds
                        longer.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5 py-2.5 last:pb-0">
                      <span className="shrink-0 rounded bg-verified-soft px-1.5 py-0.5 font-mono text-xs font-semibold text-verified">
                        02:05
                      </span>
                      <span className="max-w-[54ch] flex-1 leading-relaxed text-ink-muted line-through">
                        Add KINETIK20 promo code lower-third overlay when mentioning the
                        discount.
                      </span>
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-verified"
                      />
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-verified-border bg-verified-soft px-5 py-3.5 text-xs sm:px-6">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 aria-hidden="true" className="h-4 w-4 shrink-0 text-verified" />
                  <div>
                    <p className="font-semibold text-ink">
                      MoU Issued · <span className="font-mono">MOU/DF/2026/0001</span>
                    </p>
                    <p className="font-mono text-xs text-ink-secondary">
                      Verify hash: {DEMO_VERIFY_HASH}
                    </p>
                  </div>
                </div>
                <Link
                  href={DEMO_VERIFY_PATH}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-surface-elevated px-3.5 py-2 font-semibold text-verified ring-1 ring-verified-border transition-colors hover:bg-surface"
                >
                  <span>Verify</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>
            </aside>
          </div>
        </section>

        <section
          aria-labelledby="workflow-heading"
          className="border-y border-border bg-surface-elevated py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2
                id="workflow-heading"
                className="text-balance text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl"
              >
                Four roles, one enforced state machine
              </h2>
              <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-ink-secondary sm:text-base">
                Every status transition is validated server-side against role permissions and
                recorded in the deal activity log. Finance cannot release funds until every
                deliverable passes live verification.
              </p>
            </div>

            <ol className="mt-10 divide-y divide-border rounded-2xl border border-border bg-surface">
              {WORKFLOW_STAGES.map((stage, index) => (
                <li
                  key={stage.role}
                  className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-[180px_210px_1fr] sm:items-start sm:gap-6 sm:p-6"
                >
                  <div>
                    <p className="text-sm font-bold text-ink">
                      {index + 1}. {stage.role}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{stage.account}</p>
                  </div>
                  <div>
                    <span className="inline-flex rounded-lg border border-border bg-surface-elevated px-2.5 py-1 font-mono text-xs font-semibold text-accent">
                      {stage.transition}
                    </span>
                  </div>
                  <p className="max-w-[62ch] text-sm leading-relaxed text-ink-secondary">
                    {stage.action}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          aria-labelledby="verification-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8">
              <div className="flex items-center gap-2.5 text-verified">
                <Lock aria-hidden="true" className="h-5 w-5" />
                <h2
                  id="verification-heading"
                  className="text-xl font-bold tracking-[-0.02em] text-ink"
                >
                  Milestone-gated IDR payout & QR proof
                </h2>
              </div>
              <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-ink-secondary">
                Once all deliverables reach <code className="font-mono text-ink">live_verified</code>,
                the deal automatically enters the Finance queue with PPh 2.5% withholding
                calculated. Every generated MoU and Invoice PDF embeds a QR code pointing to its
                public verification record.
              </p>

              <dl className="mt-6 divide-y divide-border border-t border-border text-sm">
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-ink-muted">Seeded Ready-for-Finance Deal (DF-2026-0002)</dt>
                  <dd className="shrink-0 font-mono font-semibold tabular-nums text-ink">
                    {formatIDR(samplePayoutGross)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-ink-muted">PPh 2.5% Withholding Tax</dt>
                  <dd className="shrink-0 font-mono font-medium tabular-nums text-ink-secondary">
                    - {formatIDR(samplePayoutTax)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 pt-3">
                  <dt className="font-semibold text-ink">Net Creator Payout</dt>
                  <dd className="shrink-0 font-mono font-bold tabular-nums text-verified">
                    {formatIDR(samplePayoutNet)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8">
              <div>
                <div className="flex items-center gap-2.5 text-accent">
                  <Users aria-hidden="true" className="h-5 w-5" />
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-ink">
                    Walk through all 4 roles in one click
                  </h2>
                </div>
                <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-ink-secondary">
                  Demo Mode includes four pre-seeded accounts covering Creator, Campaign Manager,
                  Brand Admin, and Finance. Switch perspectives instantly without manual
                  registration—while real JWT sessions, RBAC middleware, and draft privacy rules
                  stay active.
                </p>
                <p className="mt-3 text-xs text-ink-muted">
                  All records shown on this page come from the repository&apos;s seeded demo
                  dataset.
                </p>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  <span>Enter Demo Workspace</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link
                  href={DEMO_VERIFY_PATH}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle"
                >
                  <span>View Public MoU Registry</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-elevated">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-xs font-bold text-accent-foreground"
            >
              DF
            </span>
            <span>
              <strong className="font-semibold text-ink">DealForge</strong> · Creator &amp; Brand
              Sponsorship Deal Room
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center font-medium text-ink-secondary hover:text-ink"
            >
              Demo Login
            </Link>
            <Link
              href={DEMO_VERIFY_PATH}
              className="inline-flex min-h-11 items-center font-medium text-ink-secondary hover:text-ink"
            >
              Verify Document
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
