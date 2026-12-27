"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, CheckCircle2, Loader2, User, Wallet } from "lucide-react";
import { DEMO_ROLE_ACCOUNTS } from "@/lib/demo-constants";
import type { UserRole } from "@/server/db/schema";

const ROLE_ICONS: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  creator: User,
  brand_admin: Briefcase,
  campaign_manager: CheckCircle2,
  finance: Wallet,
};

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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Unable to start demo session.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error while starting demo session. Check your connection and try again.");
    } finally {
      setLoadingRole(null);
    }
  }

  return (
    <div>
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {DEMO_ROLE_ACCOUNTS.map((card) => {
          const Icon = ROLE_ICONS[card.role];
          const isLoading = loadingRole === card.role;
          const isOtherLoading = loadingRole !== null && !isLoading;
          return (
            <button
              key={card.role}
              type="button"
              disabled={loadingRole !== null}
              aria-busy={isLoading}
              onClick={() => launch(card.role)}
              className={`group flex min-h-40 flex-col justify-between rounded-2xl border border-band-ink-border bg-band-ink-surface p-5 text-left transition-colors hover:border-band-ink-muted ${
                isOtherLoading ? "opacity-60" : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-band-ink text-band-ink-foreground">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  {isLoading ? (
                    <Loader2
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin text-band-ink-foreground"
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
                <p className="mt-0.5 text-xs text-band-ink-muted">
                  {card.name} · {card.org}
                </p>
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
