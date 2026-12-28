import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LoginWorkspace } from "@/components/login-workspace";
import { DEMO_DEFAULT_CREDENTIALS } from "@/lib/demo-constants";
import {
  ROLE_LABELS,
  resolvePostAuthRedirect,
  sanitizeNextPath,
} from "@/modules/auth/redirect";
import { getSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Sign In — DealForge",
  description:
    "Sign in to the DealForge Creator & Brand Sponsorship Deal Room or launch one of the 4 seeded RBAC demo workspaces.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const resolvedParams = await searchParams;
  const rawNext = Array.isArray(resolvedParams.next)
    ? resolvedParams.next[0]
    : resolvedParams.next;
  const nextPath = sanitizeNextPath(rawNext);
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const sessionUser = await getSessionUser();
  if (sessionUser && !isDemoMode) {
    redirect(resolvePostAuthRedirect(sessionUser.role, nextPath));
  }

  const currentUser = sessionUser
    ? {
        name: sessionUser.name,
        role: sessionUser.role,
        roleLabel: ROLE_LABELS[sessionUser.role],
        continuePath: resolvePostAuthRedirect(sessionUser.role, nextPath),
      }
    : null;

  return (
    <div className="min-h-screen bg-surface text-ink">
      <a
        href="#main-content"
        className="pointer-events-none fixed left-4 top-4 z-50 -translate-y-24 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground opacity-0 transition-transform focus:pointer-events-auto focus:translate-y-0 focus:opacity-100"
      >
        Skip to main content
      </a>

      <header className="border-b border-border bg-surface/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-lg font-bold text-ink"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-band-ink font-display text-xs font-bold text-band-ink-foreground"
            >
              DF
            </span>
            <span className="font-display text-base tracking-tight">
              DealForge
            </span>
          </Link>

          <nav aria-label="Sign-in navigation">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back to DealForge
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <LoginWorkspace
          isDemoMode={isDemoMode}
          demoCredentials={isDemoMode ? DEMO_DEFAULT_CREDENTIALS : null}
          nextPath={nextPath}
          currentUser={currentUser}
        />
      </main>
    </div>
  );
}
