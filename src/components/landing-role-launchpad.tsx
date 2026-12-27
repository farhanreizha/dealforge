"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, CheckCircle2, Loader2, User, Wallet } from "lucide-react";
import type { UserRole } from "@/server/db/schema";

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  account: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: "creator",
    title: "Creator",
    account: "Raka Pratama · Raka Tech Studio",
    summary: "Sync Media Kit, submit pitches, resolve timestamped revisions, and send live links.",
    icon: User,
  },
  {
    role: "brand_admin",
    title: "Brand Admin",
    account: "Dimas Wijaya · KopiKinetik Indonesia",
    summary: "Manage campaign budgets, review terms, and lock deals to issue verifiable MoU PDFs.",
    icon: Briefcase,
  },
  {
    role: "campaign_manager",
    title: "Campaign Manager",
    account: "Nadia Kusuma · NovaPulse Agency",
    summary: "Define deliverables, pin timestamped draft notes, and verify live publication.",
    icon: CheckCircle2,
  },
  {
    role: "finance",
    title: "Finance",
    account: "Sinta Maharani · KopiKinetik Finance",
    summary: "Issue QR-verifiable invoices with PPh 2.5%, confirm IDR payouts, and export Excel.",
    icon: Wallet,
  },
];

export function LandingRoleLaunchpad() {
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function launch(role: UserRole) {
    setError(null);
    setLoadingRole(role);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to start demo session.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error while starting demo session.");
    } finally {
      setLoadingRole(null);
    }
  }

  return (
    <div>
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-warning-border bg-warning-soft px-4 py-3 text-sm font-medium text-warning"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ROLE_CARDS.map((card) => {
          const Icon = card.icon;
          const isLoading = loadingRole === card.role;
          return (
            <button
              key={card.role}
              type="button"
              disabled={loadingRole !== null}
              onClick={() => launch(card.role)}
              className="group flex min-h-40 flex-col justify-between rounded-2xl border border-band-ink-border bg-band-ink-surface p-5 text-left transition-colors hover:border-band-ink-muted disabled:opacity-60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-band-ink text-band-ink-foreground">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  {isLoading ? (
                    <Loader2
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin text-band-ink-muted"
                    />
                  ) : (
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 text-band-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-band-ink-foreground"
                    />
                  )}
                </div>
                <p className="mt-4 font-display text-base font-semibold text-band-ink-foreground">
                  {card.title}
                </p>
                <p className="mt-0.5 text-xs text-band-ink-muted">{card.account}</p>
                <p className="mt-2.5 text-pretty text-xs leading-relaxed text-band-ink-muted">
                  {card.summary}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-band-ink-foreground">
                {isLoading ? "Opening workspace..." : `Enter as ${card.title}`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
