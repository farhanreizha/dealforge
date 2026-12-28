import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { LandingDealSpecimen } from "@/components/landing-deal-specimen";
import { LandingRoleLaunchpad } from "@/components/landing-role-launchpad";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { DEMO_PAYOUT_SPECIMEN, DEMO_VERIFY_PATH } from "@/lib/demo-constants";
import { formatIDR } from "@/lib/format";

const WORKFLOW_STAGES = [
  {
    role: "Creator",
    account: "Raka Pratama · Raka Tech Studio",
    scope: "Deal Pitch",
    fromState: "Draft",
    toState: "Submitted",
    action:
      "Syncs YouTube Media Kit stats into a frozen snapshot, submits pitches, resolves timestamped notes, and shares live links.",
  },
  {
    role: "Brand Admin",
    account: "Dimas Wijaya · KopiKinetik Indonesia",
    scope: "Deal Lock",
    fromState: "Submitted",
    toState: "Active + Auto-MoU",
    action:
      "Manages campaign budgets and schedules, approves final terms, and locks deals—issuing a numbered MoU PDF with a QR code.",
  },
  {
    role: "Campaign Manager",
    account: "Nadia Kusuma · NovaPulse Agency",
    scope: "Deliverable Gate",
    fromState: "In Review",
    toState: "Live Verified",
    action:
      "Defines deal deliverables, pins timestamped revision notes to video drafts, and verifies live publication before payout.",
  },
  {
    role: "Finance",
    account: "Sinta Maharani · KopiKinetik Finance",
    scope: "Payout Gate",
    fromState: "Ready for Finance",
    toState: "Paid",
    action:
      "Receives deals once every deliverable is live-verified, issues QR invoices with 2.5% PPh, confirms transfer proof, and exports Excel.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <a
        href="#main-content"
        className="pointer-events-none fixed left-4 top-4 z-50 -translate-y-24 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground opacity-0 transition-transform focus:pointer-events-auto focus:translate-y-0 focus:opacity-100"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg font-bold text-ink min-[1240px]:-ml-11.5"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-band-ink font-display text-sm font-bold text-band-ink-foreground"
            >
              DF
            </span>
            <span className="font-display text-lg tracking-tight">DealForge</span>
          </Link>

          <nav
            aria-label="Primary"
            className="flex items-center gap-2 sm:gap-5"
          >
            <a
              href="#workflow"
              className="hidden min-h-11 items-center text-sm font-medium text-ink-secondary transition-colors hover:text-ink md:inline-flex"
            >
              How it works
            </a>
            <a
              href="#payouts"
              className="hidden min-h-11 items-center text-sm font-medium text-ink-secondary transition-colors hover:text-ink md:inline-flex"
            >
              Payouts &amp; QR
            </a>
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
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
            <div className="max-w-xl">
              <div className="df-load-enter">
                <h1 className="font-display text-balance text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-ink sm:text-5xl">
                  One deal room from creator pitch to verified payout.
                </h1>
                <p className="mt-5 max-w-[56ch] text-pretty text-base leading-relaxed text-ink-secondary sm:text-lg">
                  DealForge replaces scattered DMs, brief docs, video folders, and invoice
                  spreadsheets with one role-gated workflow: frozen Media Kit snapshots,
                  timestamped draft revisions, QR-verifiable MoUs, and milestone-gated IDR payouts.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Link
                    href="/login"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                  >
                    <span>Open 4-Role Demo</span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                  <Link
                    href={DEMO_VERIFY_PATH}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface-elevated px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle"
                  >
                    <ShieldCheck aria-hidden="true" className="h-4 w-4 text-verified" />
                    <span>Verify Sample MoU</span>
                  </Link>
                </div>

                <p className="mt-3 text-xs text-ink-muted">
                  No sign-up required · 4 pre-loaded demo accounts · Private drafts &amp; enforced
                  role permissions
                </p>
              </div>

              <dl
                style={{ "--df-delay": "140ms" } as React.CSSProperties}
                className="df-load-enter mt-10 grid grid-cols-1 gap-4 border-t border-border pt-6 sm:grid-cols-3"
              >
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Role Permissions</dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    4 Roles + Private Drafts
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Legal &amp; Tax Engine</dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    PDF MoU/Invoice · IDR · PPh 2.5%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Public Verification</dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    No-Login QR Verification Page
                  </dd>
                </div>
              </dl>
            </div>

            <div className="df-load-specimen">
              <LandingDealSpecimen />
            </div>
          </div>
        </section>

        <section
          id="workflow"
          aria-labelledby="workflow-heading"
          className="border-y border-border bg-surface-elevated py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal className="max-w-2xl">
              <h2
                id="workflow-heading"
                className="font-display text-balance text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl"
              >
                Four roles in chronological order
              </h2>
              <p className="mt-3 max-w-[60ch] text-pretty text-sm leading-relaxed text-ink-secondary sm:text-base">
                Every transition is checked against role permissions and logged in the deal
                activity timeline. Finance cannot release funds until every deliverable is live
                and verified.
              </p>
            </ScrollReveal>

            <ol className="mt-10 divide-y divide-border rounded-2xl border border-border bg-surface">
              {WORKFLOW_STAGES.map((stage, index) => (
                <ScrollReveal
                  key={stage.role}
                  as="li"
                  delayMs={index * 65}
                  className="grid grid-cols-1 gap-3 p-5 sm:p-6 lg:grid-cols-[200px_250px_1fr] lg:items-start lg:gap-6"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-ink">
                      {index + 1}. {stage.role}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{stage.account}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-ink-muted">{stage.scope}</p>
                    <span className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-elevated px-2.5 py-1 font-mono text-xs font-semibold text-accent">
                      <span>{stage.fromState}</span>
                      <span aria-hidden="true">→</span>
                      <span className="sr-only"> to </span>
                      <span>{stage.toState}</span>
                    </span>
                  </div>
                  <p className="max-w-[60ch] text-pretty text-sm leading-relaxed text-ink-secondary">
                    {stage.action}
                  </p>
                </ScrollReveal>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="payouts"
          aria-labelledby="payouts-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20"
        >
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <ScrollReveal>
              <div className="flex items-center gap-2.5 text-verified">
                <Lock aria-hidden="true" className="h-5 w-5" />
                <h2
                  id="payouts-heading"
                  className="font-display text-balance text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl"
                >
                  Milestone-gated IDR payout &amp; QR proof
                </h2>
              </div>
              <p className="mt-4 max-w-[58ch] text-pretty text-sm leading-relaxed text-ink-secondary sm:text-base">
                Once every deliverable reaches Live Verified, the deal enters the Finance queue
                automatically with PPh 2.5% (Indonesian income tax withholding) calculated. Every
                generated MoU and Invoice PDF embeds a QR code linked to its public verification
                page.
              </p>
              <p className="mt-3 max-w-[58ch] text-pretty text-xs leading-relaxed text-ink-muted">
                The ledger on the right shows a second sample deal from the demo workspace (
                <span className="font-mono font-semibold text-ink">
                  {DEMO_PAYOUT_SPECIMEN.code}
                </span>
                , {DEMO_PAYOUT_SPECIMEN.brandName}) that has already cleared live verification.
              </p>
              <div className="mt-6">
                <Link
                  href={DEMO_VERIFY_PATH}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-strong bg-surface-elevated px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle"
                >
                  <ShieldCheck aria-hidden="true" className="h-4 w-4 text-verified" />
                  <span>Verify Sample MoU</span>
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal
              delayMs={110}
              className="rounded-2xl border border-border bg-surface-elevated p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-ink-muted">
                    SAMPLE PAYOUT LEDGER · {DEMO_PAYOUT_SPECIMEN.code}
                  </p>
                  <p className="mt-1 font-display text-base font-semibold text-ink">
                    {DEMO_PAYOUT_SPECIMEN.title}
                  </p>
                </div>
                <span className="inline-flex items-center rounded-full bg-verified-soft px-2.5 py-1 text-xs font-semibold text-verified">
                  Ready for Finance
                </span>
              </div>

              <dl className="divide-y divide-border border-t border-border text-sm">
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-ink-muted">Agreed Gross Amount</dt>
                  <dd className="shrink-0 font-mono font-semibold tabular-nums text-ink">
                    {formatIDR(DEMO_PAYOUT_SPECIMEN.grossAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-ink-muted">PPh 2.5% (Indonesian tax withholding)</dt>
                  <dd className="shrink-0 font-mono font-medium tabular-nums text-ink-secondary">
                    - {formatIDR(DEMO_PAYOUT_SPECIMEN.taxAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 pt-3.5">
                  <dt className="font-semibold text-ink">Net Creator Payout</dt>
                  <dd className="shrink-0 font-mono text-base font-bold tabular-nums text-verified">
                    {formatIDR(DEMO_PAYOUT_SPECIMEN.netAmount)}
                  </dd>
                </div>
              </dl>
            </ScrollReveal>
          </div>
        </section>

        <section
          aria-labelledby="launchpad-heading"
          className="bg-band-ink py-16 text-band-ink-foreground lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal className="max-w-2xl">
              <h2
                id="launchpad-heading"
                className="font-display text-balance text-2xl font-bold tracking-[-0.02em] text-band-ink-foreground sm:text-3xl"
              >
                Walk through all four roles in one click
              </h2>
              <p className="mt-3 max-w-[58ch] text-pretty text-sm leading-relaxed text-band-ink-muted sm:text-base">
                Pick any pre-loaded account below to enter its live workspace immediately—zero
                sign-up, real session cookies, and enforced role permissions.
              </p>
            </ScrollReveal>

            <ScrollReveal delayMs={90} className="mt-8">
              <LandingRoleLaunchpad />
            </ScrollReveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-elevated">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5 min-[1240px]:-ml-10.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-band-ink font-display text-xs font-bold text-band-ink-foreground"
            >
              DF
            </span>
            <span>
              <strong className="font-display font-semibold text-ink">DealForge</strong> · Creator
              &amp; Brand Sponsorship Deal Room
            </span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center font-medium text-ink-secondary transition-colors hover:text-ink"
            >
              Open 4-Role Demo
            </Link>
            <Link
              href={DEMO_VERIFY_PATH}
              className="inline-flex min-h-11 items-center font-medium text-ink-secondary transition-colors hover:text-ink"
            >
              Verify Sample MoU
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
