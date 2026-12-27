"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { DEMO_ROLE_ACCOUNTS } from "@/lib/demo-constants";
import type { UserRole } from "@/server/db/schema";

interface DemoRoleSwitcherProps {
  currentRole?: UserRole;
  variant?: "bar" | "inline";
}

export function DemoRoleSwitcher({
  currentRole,
  variant = "inline",
}: DemoRoleSwitcherProps) {
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return null;
  }

  async function handleSwitch(role: UserRole) {
    if (role === currentRole && loadingRole === null) return;
    setLoadingRole(role);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok || !data.redirectTo) {
        setError(data.error ?? "Unable to switch demo role. Please try again.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error while switching demo role.");
    } finally {
      setLoadingRole(null);
    }
  }

  const isBar = variant === "bar";

  return (
    <div
      className={
        isBar
          ? "border-b border-band-ink-border bg-band-ink text-band-ink-foreground"
          : "rounded-xl border border-border bg-surface-subtle px-2.5 py-1.5"
      }
    >
      <div
        className={
          isBar
            ? "mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6"
            : "flex flex-wrap items-center gap-1.5"
        }
      >
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              isBar ? "text-band-ink-muted" : "text-ink-secondary"
            }`}
          >
            <Sparkles
              aria-hidden="true"
              className={`h-3.5 w-3.5 ${isBar ? "text-accent-soft" : "text-accent"}`}
            />
            Demo Role
          </span>

          {/* Mobile compact selector to avoid multi-row header wrapping */}
          <div className="flex items-center gap-2 md:hidden">
            <select
              aria-label="Switch demo role"
              value={currentRole ?? ""}
              disabled={loadingRole !== null}
              onChange={(e) => {
                const next = e.target.value as UserRole;
                if (next) void handleSwitch(next);
              }}
              className={`min-h-11 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 ${
                isBar
                  ? "border-band-ink-border bg-band-ink-surface text-band-ink-foreground"
                  : "border-border bg-surface-elevated text-ink"
              }`}
            >
              {DEMO_ROLE_ACCOUNTS.map((item) => (
                <option key={item.role} value={item.role}>
                  {item.shortLabel} ({item.name})
                </option>
              ))}
            </select>
            {loadingRole && (
              <span
                role="status"
                aria-live="polite"
                className={`text-xs font-medium ${
                  isBar ? "text-band-ink-muted" : "text-ink-muted"
                }`}
              >
                Switching...
              </span>
            )}
          </div>
        </div>

        {/* Desktop 1-click pill switcher */}
        <div
          role="group"
          aria-label="Demo role switcher"
          className="hidden flex-wrap items-center gap-1.5 md:inline-flex"
        >
          {DEMO_ROLE_ACCOUNTS.map((item) => {
            const active = item.role === currentRole;
            const isLoading = loadingRole === item.role;
            return (
              <button
                key={item.role}
                type="button"
                aria-pressed={active}
                aria-busy={isLoading}
                disabled={loadingRole !== null}
                onClick={() => void handleSwitch(item.role)}
                className={`min-h-9 rounded-lg px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  active
                    ? isBar
                      ? "bg-surface-elevated text-ink"
                      : "bg-accent text-accent-foreground"
                    : isBar
                      ? "border border-band-ink-border bg-band-ink-surface text-band-ink-foreground hover:border-band-ink-muted/60"
                      : "border border-border bg-surface-elevated text-ink-secondary hover:border-border-strong hover:text-ink"
                }`}
              >
                {isLoading ? "Switching..." : item.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className={
            isBar
              ? "mx-auto max-w-7xl px-4 pb-2 text-xs font-medium text-danger-border sm:px-6"
              : "mt-1.5 text-xs font-medium text-danger"
          }
        >
          {error}
        </div>
      )}
    </div>
  );
}
