"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Briefcase, CheckCircle2, Sparkles, User, Wallet } from "lucide-react";
import type { UserRole } from "@/server/db/schema";

const DEMO_ACCOUNTS: {
  role: UserRole;
  title: string;
  name: string;
  org: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: "creator",
    title: "Creator",
    name: "Raka Pratama",
    org: "Raka Tech Studio",
    desc: "Sync Media Kit, pitch campaigns, resolve timestamped revisions, and submit live links.",
    icon: User,
  },
  {
    role: "brand_admin",
    title: "Brand Admin",
    name: "Dimas Wijaya",
    org: "KopiKinetik Indonesia",
    desc: "Manage campaign budgets, approve final terms, and lock deals to issue MoU PDFs.",
    icon: Briefcase,
  },
  {
    role: "campaign_manager",
    title: "Campaign Manager",
    name: "Nadia Kusuma",
    org: "NovaPulse Agency",
    desc: "Review creator pitches, leave timestamped draft notes, and verify live publication.",
    icon: CheckCircle2,
  },
  {
    role: "finance",
    title: "Finance",
    name: "Sinta Maharani",
    org: "KopiKinetik Finance",
    desc: "Verify milestone payouts, issue QR invoices with PPh 2.5%, and export Excel reports.",
    icon: Wallet,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("creator@dealforge.dev");
  const [password, setPassword] = useState("dealforge123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sign-in failed.");
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoSwitch(role: UserRole) {
    setError(null);
    setLoading(true);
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
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface px-4 py-12 text-ink">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-[1fr_1.15fr]">
        <div className="rounded-2xl border border-border bg-surface-elevated p-8">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 font-bold text-ink">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-band-ink font-display text-sm text-band-ink-foreground"
            >
              DF
            </span>
            <span className="font-display text-lg">DealForge</span>
          </Link>

          <h1 className="mt-6 font-display text-2xl font-bold text-ink">
            Sign in to the Deal Room
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Use a registered account or launch any of the four demo roles in one click.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-ink">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-ink">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-4 text-xs text-ink-muted">
            Default password for all demo accounts:{" "}
            <code className="font-mono font-semibold text-ink">dealforge123</code>
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface-elevated p-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            1-Click Demo Role Switcher
          </div>
          <h2 className="mt-3 font-display text-xl font-bold text-ink">
            Explore all 4 role perspectives
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Walk through the full sponsorship lifecycle from Creator to Finance without manual
            registration.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoSwitch(acc.role)}
                  className="group rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:border-border-strong hover:bg-surface-elevated disabled:opacity-60"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                    />
                  </div>
                  <p className="mt-3 font-display text-sm font-bold text-ink">
                    {acc.title}
                  </p>
                  <p className="text-xs font-medium text-accent">
                    {acc.name} · {acc.org}
                  </p>
                  <p className="mt-1.5 text-pretty text-xs leading-relaxed text-ink-secondary">
                    {acc.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
