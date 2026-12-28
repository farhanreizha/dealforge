import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function VerifyShellHeader() {
  return (
    <>
      <a
        href="#main-content"
        className="pointer-events-none fixed left-4 top-4 z-50 -translate-y-24 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground opacity-0 transition-transform focus:pointer-events-auto focus:translate-y-0 focus:opacity-100 print:hidden"
      >
        Skip to main content
      </a>

      <header className="border-b border-border bg-surface/95 print:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="ml-4.75 inline-flex min-h-11 items-center gap-2.5 rounded-lg font-bold text-ink"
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

          <nav aria-label="Verification navigation">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to DealForge
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}
