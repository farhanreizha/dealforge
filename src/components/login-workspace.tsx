"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  User,
  Wallet,
} from "lucide-react";
import {
  DEMO_DEFAULT_CREDENTIALS,
  DEMO_ROLE_ACCOUNTS,
} from "@/lib/demo-constants";
import type { UserRole } from "@/server/db/schema";

const ROLE_ICONS: Record<
  UserRole,
  React.ComponentType<{ className?: string }>
> = {
  creator: User,
  brand_admin: Briefcase,
  campaign_manager: CheckCircle2,
  finance: Wallet,
};

export interface LoginWorkspaceProps {
  isDemoMode: boolean;
  nextPath: string | null;
  currentUser: {
    name: string;
    role: UserRole;
    roleLabel: string;
    continuePath: string;
  } | null;
}

type PendingAction = "credentials" | UserRole | null;

export function LoginWorkspace({
  isDemoMode,
  nextPath,
  currentUser,
}: LoginWorkspaceProps) {
  const router = useRouter();
  const submitButtonRef = useRef<HTMLButtonElement | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const isBusy = pendingAction !== null;

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setDemoError(null);
    setPendingAction("credentials");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          next: nextPath ?? undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error ?? "Sign-in failed. Please try again.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setFormError(
        "Unable to reach the server. Check your connection and try again."
      );
    } finally {
      setPendingAction(null);
    }
  }

  async function handleDemoSwitch(role: UserRole) {
    setFormError(null);
    setDemoError(null);
    setPendingAction(role);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          next: nextPath ?? undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDemoError(data.error ?? "Unable to start demo session.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setDemoError(
        "Unable to reach the server. Check your connection and try again."
      );
    } finally {
      setPendingAction(null);
    }
  }

  function handleFillDemoCredentials() {
    setEmail(DEMO_DEFAULT_CREDENTIALS.email);
    setPassword(DEMO_DEFAULT_CREDENTIALS.password);
    setFormError(null);
    submitButtonRef.current?.focus();
  }

  const isCredentialPending = pendingAction === "credentials";
  const isOtherPendingForForm = isBusy && !isCredentialPending;

  return (
    <div className="space-y-6">
      {currentUser ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-verified-border bg-verified-soft px-5 py-3.5 text-sm"
        >
          <p className="text-ink">
            Signed in as{" "}
            <strong className="font-semibold">{currentUser.name}</strong> (
            {currentUser.roleLabel}). You can return to your workspace or switch
            to another role below.
          </p>
          <Link
            href={currentUser.continuePath}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-verified px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95"
          >
            Continue to Workspace
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      <div
        className={
          isDemoMode
            ? "grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-start"
            : "mx-auto max-w-md"
        }
      >
        {isDemoMode ? (
          <section
            aria-labelledby="demo-launchpad-heading"
            className="overflow-hidden rounded-2xl border border-band-ink-border bg-band-ink text-band-ink-foreground"
          >
            <div className="border-b border-band-ink-border px-6 py-6 sm:px-7">
              <h2
                id="demo-launchpad-heading"
                className="font-display text-xl font-bold tracking-tight text-band-ink-foreground sm:text-2xl"
              >
                Explore all 4 role perspectives
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-band-ink-muted">
                Launch any seeded workspace in one click to trace a deal from
                Creator pitch to verified IDR payout.
              </p>

              {demoError ? (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
                >
                  {demoError}
                </div>
              ) : null}
            </div>

            <ol className="divide-y divide-band-ink-border">
              {DEMO_ROLE_ACCOUNTS.map((acc, index) => {
                const Icon = ROLE_ICONS[acc.role];
                const isRolePending = pendingAction === acc.role;
                const isOtherPending = isBusy && !isRolePending;
                const isCurrentRole = currentUser?.role === acc.role;
                const showStartHere = !currentUser && index === 0;

                return (
                  <li key={acc.role}>
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-busy={isRolePending}
                      onClick={() => handleDemoSwitch(acc.role)}
                      className={`group flex min-h-11 w-full items-start gap-4 px-6 py-4 text-left transition-colors hover:bg-band-ink-surface active:bg-band-ink-surface sm:px-7 ${
                        isOtherPending ? "opacity-60" : ""
                      }`}
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-band-ink-border bg-band-ink-surface text-band-ink-foreground transition-colors group-hover:border-band-ink-muted">
                        <Icon aria-hidden="true" className="h-4 w-4" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-band-ink-foreground">
                            {acc.title}
                          </span>
                          <span className="font-mono text-xs text-band-ink-muted">
                            {acc.stage}
                          </span>
                          {isCurrentRole ? (
                            <span className="rounded-full border border-verified-border bg-verified px-2 py-0.5 text-[11px] font-semibold text-white">
                              Current
                            </span>
                          ) : showStartHere ? (
                            <span className="rounded-full border border-band-ink-border bg-band-ink-surface px-2 py-0.5 text-[11px] font-medium text-band-ink-foreground">
                              Start here
                            </span>
                          ) : null}
                        </div>

                        <p className="mt-0.5 text-xs font-medium text-band-ink-muted">
                          {acc.name} · {acc.org}
                        </p>

                        <p className="mt-1.5 text-pretty text-xs leading-relaxed text-band-ink-muted">
                          {acc.summary}
                        </p>
                      </div>

                      <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-band-ink-foreground">
                        {isRolePending ? (
                          <>
                            <Loader2
                              aria-hidden="true"
                              className="h-4 w-4 animate-spin"
                            />
                            <span className="hidden sm:inline">Opening...</span>
                          </>
                        ) : (
                          <ArrowRight
                            aria-hidden="true"
                            className="h-4 w-4 text-band-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-band-ink-foreground"
                          />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        <section
          aria-labelledby="credential-signin-heading"
          className="rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8"
        >
          <h1
            id="credential-signin-heading"
            className="font-display text-2xl font-bold tracking-tight text-ink"
          >
            Sign in to the Deal Room
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
            {isDemoMode
              ? "Sign in with a registered workspace email, or pick a demo role alongside."
              : "Enter your registered workspace email and password to continue."}
          </p>

          {nextPath ? (
            <p className="mt-3 rounded-xl border border-border bg-surface-subtle/60 px-3.5 py-2 text-xs text-ink-secondary">
              You will be returned to{" "}
              <code className="break-all font-mono font-semibold text-ink">
                {nextPath}
              </code>{" "}
              after signing in.
            </p>
          ) : null}

          {formError ? (
            <div
              id="login-error"
              role="alert"
              className="mt-4 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
            >
              {formError}
            </div>
          ) : null}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-ink"
              >
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="name@company.com"
                required
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? "login-error" : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-ink"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  minLength={6}
                  placeholder="Enter your password"
                  required
                  aria-invalid={Boolean(formError)}
                  aria-describedby={formError ? "login-error" : undefined}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="min-h-11 w-full rounded-xl border border-border-strong bg-surface-elevated py-2.5 pl-3.5 pr-12 text-sm text-ink placeholder:text-ink-muted focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-r-xl text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Eye aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              ref={submitButtonRef}
              type="submit"
              disabled={isBusy}
              aria-busy={isCredentialPending}
              className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover ${
                isOtherPendingForForm ? "opacity-60" : ""
              }`}
            >
              {isCredentialPending ? (
                <>
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {isDemoMode ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-ink-muted">
              <span>
                Demo password:{" "}
                <code className="font-mono font-semibold text-ink">
                  {DEMO_DEFAULT_CREDENTIALS.password}
                </code>
              </span>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleFillDemoCredentials}
                className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft hover:text-accent-hover disabled:opacity-60"
              >
                Fill demo credentials
              </button>
            </div>
          ) : null}

          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Workspace accounts are provisioned by your brand or agency admin.
            Contact your admin if you need a password reset.
          </p>
        </section>
      </div>
    </div>
  );
}
