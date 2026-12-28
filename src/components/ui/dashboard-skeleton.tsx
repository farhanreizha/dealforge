import { BrandMark } from "@/components/ui/brand-mark";
import { Skeleton } from "@/components/ui/skeleton";

export interface DashboardLoadingSkeletonProps {
  label?: string;
  children: React.ReactNode;
}

/**
 * Mirrors DashboardShell geometry during Next.js App Router streaming
 * so server/database fetches never cause layout shift.
 */
export function DashboardLoadingSkeleton({
  label = "Loading workspace data...",
  children,
}: DashboardLoadingSkeletonProps) {
  const showDemoBar = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="min-h-screen bg-surface text-ink"
    >
      <span className="sr-only">{label}</span>

      {showDemoBar && (
        <div className="border-b border-band-ink-border bg-band-ink">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <Skeleton tone="ink" className="h-4 w-40 rounded-md" />
            <div className="hidden items-center gap-1.5 sm:flex">
              <Skeleton tone="ink" className="h-7 w-20 rounded-lg" />
              <Skeleton tone="ink" className="h-7 w-24 rounded-lg" />
              <Skeleton tone="ink" className="h-7 w-20 rounded-lg" />
              <Skeleton tone="ink" className="h-7 w-20 rounded-lg" />
            </div>
          </div>
        </div>
      )}

      <header className="border-b border-border bg-surface-elevated/95 backdrop-blur sm:sticky sm:top-0 sm:z-20">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark
              monogramClassName="-ml-1.75"
              wordmarkClassName="text-lg"
            />
            <Skeleton className="hidden h-5 w-32 rounded-md sm:block" />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end gap-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-11 w-24 rounded-xl sm:h-9" />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[224px_1fr]">
        <aside aria-hidden="true">
          <div className="flex gap-1.5 overflow-hidden pb-1 lg:flex-col lg:gap-1 lg:pb-0">
            <Skeleton className="h-11 w-36 shrink-0 rounded-xl lg:w-full" />
            <Skeleton className="h-11 w-36 shrink-0 rounded-xl lg:w-full" />
            <Skeleton className="h-11 w-32 shrink-0 rounded-xl lg:w-full" />
          </div>
        </aside>

        <main className="min-w-0 space-y-8">
          <div className="border-b border-border pb-4">
            <Skeleton className="h-8 w-64 max-w-full sm:h-9 sm:w-80" />
            <Skeleton className="mt-2.5 h-4 w-full max-w-xl" />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
