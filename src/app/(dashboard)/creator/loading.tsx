import {
  DashboardLoadingSkeleton,
  Skeleton,
  SurfaceCard,
} from "@/components/ui";

export default function CreatorDashboardLoading() {
  return (
    <DashboardLoadingSkeleton label="Loading Creator workspace...">
      {/* My Deals section */}
      <SurfaceCard className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-8 w-20 rounded-full" />
            ))}
          </div>
        </div>

        <div className="divide-y divide-border">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                </div>
                <Skeleton className="h-5 w-72 max-w-full" />
                <Skeleton className="h-3.5 w-56 max-w-full" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>

      {/* Dark-ink Media Kit ledger */}
      <section className="rounded-2xl border border-band-ink-border bg-band-ink p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton tone="ink" className="h-5 w-44" />
            <Skeleton tone="ink" className="h-3.5 w-64 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton tone="ink" className="h-9 w-32 rounded-xl" />
            <Skeleton tone="ink" className="h-9 w-28 rounded-xl" />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-band-ink-border pt-5 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <Skeleton tone="ink" className="h-3 w-20" />
              <Skeleton tone="ink" className="h-6 w-24" />
            </div>
          ))}
        </div>
      </section>

      {/* Explore Open Campaigns */}
      <SurfaceCard className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-3.5 w-80 max-w-full" />
          </div>
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-5 w-60 max-w-full" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>
    </DashboardLoadingSkeleton>
  );
}
