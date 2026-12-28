import { Skeleton } from "@/components/ui";
import { VerifyShellHeader } from "@/components/verify-shell-header";

export default function VerifyDocumentLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="min-h-screen bg-surface text-ink"
    >
      <span className="sr-only">Verifying document record...</span>
      <VerifyShellHeader />

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface-elevated">
          <div className="border-b border-border bg-surface-subtle px-6 py-5">
            <div className="flex items-start gap-3">
              <Skeleton className="mt-1 h-6 w-6 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-6 w-60 max-w-full" />
                <Skeleton className="h-4 w-full max-w-md" />
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-6 w-48" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>

            <div className="divide-y divide-border border-t border-border">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 py-3.5"
                >
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-4 w-44" />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Skeleton className="h-11 w-32 rounded-xl" />
              <Skeleton className="h-11 w-36 rounded-xl" />
              <Skeleton className="h-11 w-28 rounded-xl" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
