import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { BrandMark, buttonVariants } from "@/components/ui";

export default function GlobalNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <header className="border-b border-border bg-surface-elevated/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <BrandMark />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12 sm:px-6">
        <section className="w-full rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-accent">
              <Compass aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-ink-muted">
                404 · PAGE NOT FOUND
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
                We couldn&apos;t find that page
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                The link may be outdated, mistyped, or no longer available in
                DealForge.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Return to DealForge
            </Link>
            <Link
              href="/login"
              className={buttonVariants({ variant: "secondary", size: "md" })}
            >
              Sign In
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
