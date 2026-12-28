"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";

export default function DashboardErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12 text-ink sm:px-6">
      <section
        role="alert"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-surface-elevated"
      >
        <div className="border-b border-danger-border bg-danger-soft px-6 py-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-danger"
            />
            <div>
              <h1 className="font-display text-lg font-bold text-ink sm:text-xl">
                Something went wrong loading this workspace
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                An unexpected error interrupted this view. Your saved deal data
                is safe—try reloading the section below.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 px-6 py-5">
          {error.digest && (
            <p className="font-mono text-xs text-ink-muted">
              Reference ID: {error.digest}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="md" onClick={reset}>
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Try Again
            </Button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-elevated px-4 py-2 text-sm font-semibold text-ink transition hover:border-border-strong hover:bg-surface-subtle"
            >
              Return Home
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
