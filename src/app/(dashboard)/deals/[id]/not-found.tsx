import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export default function DealRoomNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <header className="border-b border-border bg-surface-elevated/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 font-display font-bold text-ink"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-band-ink font-display text-xs font-bold text-band-ink-foreground"
            >
              DF
            </span>
            <span className="text-base tracking-tight">DealForge</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12 sm:px-6">
        <section className="w-full overflow-hidden rounded-2xl border border-border bg-surface-elevated">
          <div className="border-b border-border bg-surface px-6 py-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-elevated text-ink-secondary">
                <Lock aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-xs font-semibold text-ink-muted">
                  DEAL ROOM UNAVAILABLE
                </p>
                <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                  Deal Room Not Found
                </h1>
              </div>
            </div>
          </div>

          <div className="space-y-4 px-6 py-6 text-sm leading-relaxed text-ink-secondary">
            <p>
              This deal either does not exist or is not accessible from your
              current workspace account.
            </p>
            <p className="text-xs text-ink-muted">
              For privacy, unpublished creator drafts and deals belonging to
              other creators cannot be viewed directly by URL.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition hover:bg-accent-hover"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                Back to Workspace
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-border-strong hover:bg-surface-subtle"
              >
                DealForge Home
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
