"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  FileCheck2,
  Loader2,
  Lock,
} from "lucide-react";
import { useDemoSwitchMutation } from "@/hooks/use-auth-mutations";
import { extractErrorMessage } from "@/lib/client-api";
import {
  DEMO_DEAL_SPECIMEN,
  DEMO_ROLE_ACCOUNTS,
  DEMO_VERIFY_PATH,
} from "@/lib/demo-constants";
import { formatIDR } from "@/lib/format";
import type { UserRole } from "@/server/db/schema";

const ROLE_TABS = DEMO_ROLE_ACCOUNTS.map((acc) => ({
  id: acc.role,
  label: acc.title,
  shortLabel: acc.role === "brand_admin" ? "Brand" : acc.shortLabel,
  account: acc.name,
}));

type RevisionItem = {
  id: string;
  timestamp: string;
  text: string;
  resolved: boolean;
};

const INITIAL_REVISIONS: RevisionItem[] = [
  {
    id: "rev_1",
    timestamp: "01:18",
    text: "Lift exposure on the Cold Brew bottle label or hold the shot 2 seconds longer.",
    resolved: false,
  },
  {
    id: "rev_2",
    timestamp: "02:05",
    text: "Add KINETIK20 promo code lower-third when mentioning the discount.",
    resolved: true,
  },
];

export function LandingDealSpecimen() {
  const router = useRouter();
  const [activeRole, setActiveRole] = useState<UserRole>("creator");
  const [revisions, setRevisions] = useState<RevisionItem[]>(INITIAL_REVISIONS);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const demoSwitchMutation = useDemoSwitchMutation();
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const launching = demoSwitchMutation.isPending;

  const openCount = revisions.filter((item) => !item.resolved).length;
  const resolvedCount = revisions.length - openCount;
  const currentTab = ROLE_TABS.find((tab) => tab.id === activeRole) ?? ROLE_TABS[0];

  function toggleRevision(id: string) {
    setRevisions((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, resolved: !item.resolved } : item
      )
    );
  }

  async function handleLaunchRole() {
    setLaunchError(null);
    try {
      const data = await demoSwitchMutation.mutateAsync({ role: activeRole });
      router.push(data.redirectTo);
      router.refresh();
    } catch (err) {
      setLaunchError(
        extractErrorMessage(
          err,
          "Unable to launch demo session. Try opening the sign-in page instead."
        )
      );
    }
  }

  return (
    <aside
      aria-label="Interactive sample Deal Room preview"
      className="overflow-hidden rounded-2xl bg-surface-elevated shadow-[0_1px_2px_rgba(20,20,19,0.06),0_18px_38px_-18px_rgba(20,20,19,0.18)]"
    >
      <div className="divide-y divide-border px-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3 py-5">
          <div>
            <p className="font-mono text-xs font-semibold text-ink-muted">
              SAMPLE DEMO DEAL · {DEMO_DEAL_SPECIMEN.code}
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold tracking-[-0.01em] text-ink">
              {DEMO_DEAL_SPECIMEN.title}
            </h2>
            <p className="text-xs text-ink-muted">
              {DEMO_DEAL_SPECIMEN.brandName} × {DEMO_DEAL_SPECIMEN.creatorName} (
              {DEMO_DEAL_SPECIMEN.creatorHandle})
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="inline-flex items-center rounded-full bg-verified-soft px-2.5 py-1 text-xs font-semibold text-verified">
              Active Deal
            </span>
            <p className="mt-1.5 font-mono text-sm font-bold tabular-nums text-ink">
              {formatIDR(DEMO_DEAL_SPECIMEN.agreedAmount)}
            </p>
          </div>
        </div>

        <div className="py-3">
          <p className="text-xs font-medium text-ink-muted">
            Preview this deal as each role:
          </p>
          <div
            role="tablist"
            aria-label="Preview Deal Room by role"
            className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4"
          >
            {ROLE_TABS.map((tab) => {
              const selected = tab.id === activeRole;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`specimen-panel-${tab.id}`}
                  id={`specimen-tab-${tab.id}`}
                  onClick={() => setActiveRole(tab.id)}
                  className={`min-h-11 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? "bg-band-ink text-band-ink-foreground"
                      : "bg-surface-subtle text-ink-secondary hover:bg-border hover:text-ink"
                  }`}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div
          key={activeRole}
          id={`specimen-panel-${activeRole}`}
          role="tabpanel"
          aria-labelledby={`specimen-tab-${activeRole}`}
          className="df-panel-enter divide-y divide-border"
        >
          {activeRole === "creator" && (
            <>
              <div className="py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    Frozen Media Kit Snapshot
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    Captured at pitch
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <dt className="text-ink-muted">Subscribers</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                      {DEMO_DEAL_SPECIMEN.subscribers}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Avg. Views</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                      {DEMO_DEAL_SPECIMEN.avgViews}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Engagement</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                      {DEMO_DEAL_SPECIMEN.engagementRate}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    Timestamped Revisions (click to toggle)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning">
                    <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                    {openCount} Open · {resolvedCount} Resolved
                  </span>
                </div>
                <ul className="mt-2.5 divide-y divide-border text-xs">
                  {revisions.map((item) => (
                    <li key={item.id} className="py-1.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => toggleRevision(item.id)}
                        aria-pressed={item.resolved}
                        className="flex min-h-11 w-full items-start gap-2.5 rounded-lg px-1.5 py-2 text-left transition-colors hover:bg-surface"
                      >
                        <span className="sr-only">
                          {item.resolved ? "Resolved revision: " : "Open revision: "}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-xs font-semibold ${
                            item.resolved
                              ? "bg-verified-soft text-verified"
                              : "bg-accent-soft text-accent"
                          }`}
                        >
                          {item.timestamp}
                        </span>
                        <span
                          className={`max-w-[50ch] flex-1 leading-relaxed ${
                            item.resolved
                              ? "text-ink-muted line-through"
                              : "text-ink-secondary"
                          }`}
                        >
                          {item.text}
                        </span>
                        {item.resolved ? (
                          <CheckCircle2
                            aria-hidden="true"
                            className="mt-0.5 h-4 w-4 shrink-0 text-verified"
                          />
                        ) : (
                          <Circle
                            aria-hidden="true"
                            className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                          />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {activeRole === "brand_admin" && (
            <div className="space-y-3 py-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">Deal Lock &amp; MoU Control</span>
                <span className="rounded-full bg-verified-soft px-2.5 py-0.5 font-semibold text-verified">
                  Locked by Dimas Wijaya
                </span>
              </div>
              <p className="max-w-[54ch] text-pretty leading-relaxed text-ink-secondary">
                Approving a creator pitch transitions the deal to Active and automatically
                generates a numbered MoU PDF with a public QR verification link.
              </p>
              <dl className="divide-y divide-border border-t border-border">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-ink-muted">Campaign Budget Allocation</dt>
                  <dd className="font-mono font-semibold tabular-nums text-ink">
                    {formatIDR(DEMO_DEAL_SPECIMEN.agreedAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-ink-muted">Draft Pitch Privacy</dt>
                  <dd className="font-semibold text-ink">Creator-only until submitted</dd>
                </div>
              </dl>
            </div>
          )}

          {activeRole === "campaign_manager" && (
            <div className="space-y-3 py-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">Deliverable Verification Queue</span>
                <span className="rounded-full bg-warning-soft px-2.5 py-0.5 font-semibold text-warning">
                  1 of 2 Live Verified
                </span>
              </div>
              <p className="max-w-[54ch] text-pretty leading-relaxed text-ink-secondary">
                Campaign Managers pin timestamped revision notes to video drafts and verify
                live publication URLs before the deal unlocks for Finance.
              </p>
              <ul className="divide-y divide-border border-t border-border">
                <li className="flex items-center justify-between gap-3 py-2.5">
                  <span className="font-medium text-ink">
                    YouTube Integration — Deep Work Routine
                  </span>
                  <span className="shrink-0 font-mono font-semibold text-warning">
                    Revision Requested
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3 py-2.5">
                  <span className="font-medium text-ink">
                    Instagram Reels — 30s Pouring Shot
                  </span>
                  <span className="shrink-0 font-mono font-semibold text-verified">
                    Live Verified
                  </span>
                </li>
              </ul>
            </div>
          )}

          {activeRole === "finance" && (
            <div className="space-y-3 py-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">Milestone-Gated Payout Preview</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-0.5 font-semibold text-ink-secondary">
                  <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                  Waiting for Live Verification
                </span>
              </div>
              <dl className="divide-y divide-border border-t border-border">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-ink-muted">Agreed Gross ({DEMO_DEAL_SPECIMEN.code})</dt>
                  <dd className="font-mono font-semibold tabular-nums text-ink">
                    {formatIDR(DEMO_DEAL_SPECIMEN.agreedAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-ink-muted">PPh 2.5% (Indonesian tax withholding)</dt>
                  <dd className="font-mono font-medium tabular-nums text-ink-secondary">
                    - {formatIDR(DEMO_DEAL_SPECIMEN.taxAmount)}
                  </dd>
                </div>
                <div className="flex items-center justify-between pt-2.5">
                  <dt className="font-semibold text-ink">Projected Net Payout</dt>
                  <dd className="font-mono font-bold tabular-nums text-verified">
                    {formatIDR(DEMO_DEAL_SPECIMEN.netAmount)}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>

      {launchError && (
        <div
          role="alert"
          className="border-t border-warning-border bg-warning-soft px-5 py-2.5 text-xs font-medium text-warning sm:px-6"
        >
          {launchError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-verified-border bg-verified-soft px-5 py-3.5 text-xs sm:px-6">
        <div className="flex items-center gap-2.5">
          <FileCheck2 aria-hidden="true" className="h-4 w-4 shrink-0 text-verified" />
          <div>
            <p className="font-semibold text-ink">
              MoU Issued · <span className="font-mono">{DEMO_DEAL_SPECIMEN.mouNumber}</span>
            </p>
            <p className="font-mono text-xs text-ink-secondary">
              Verification ID: {DEMO_DEAL_SPECIMEN.verifyHash}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={DEMO_VERIFY_PATH}
            aria-label={`Verify sample MoU ${DEMO_DEAL_SPECIMEN.mouNumber}`}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-surface-elevated px-3 py-2 font-semibold text-verified ring-1 ring-verified-border transition-colors hover:bg-surface"
          >
            <span>Verify Sample MoU</span>
          </Link>
          {isDemoMode ? (
            <button
              type="button"
              disabled={launching}
              aria-busy={launching}
              onClick={() => void handleLaunchRole()}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {launching ? (
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              <span>Launch as {currentTab.shortLabel}</span>
              {!launching ? <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" /> : null}
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              <span>Sign in to Deal Room</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
