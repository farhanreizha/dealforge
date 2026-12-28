import {
  DashboardLoadingSkeleton,
  Skeleton,
  SurfaceCard,
} from "@/components/ui";

export default function DealRoomLoading() {
  return (
    <DashboardLoadingSkeleton label="Loading Deal Room...">
      {/* Back link + Lifecycle Stepper */}
      <div className="space-y-4">
        <Skeleton className="h-5 w-40" />
        <SurfaceCard className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-9 w-full rounded-xl" />
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Main 2-column Deal Room grid */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        {/* Left column: Deliverables & Review */}
        <div className="space-y-6">
          <SurfaceCard className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-3.5 w-64 max-w-full" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />

            <div className="space-y-4 pt-2">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="space-y-3 rounded-xl border border-border bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Skeleton className="h-5 w-56 max-w-full" />
                    <Skeleton className="h-5 w-28 rounded-full" />
                  </div>
                  <Skeleton className="h-3.5 w-44" />
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Skeleton className="h-9 w-32 rounded-xl" />
                    <Skeleton className="h-9 w-28 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          </SurfaceCard>
        </div>

        {/* Right sticky context rail */}
        <div className="space-y-6">
          <SurfaceCard className="space-y-3.5">
            <Skeleton className="h-5 w-44" />
            <div className="grid grid-cols-3 gap-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-5 w-14" />
                </div>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard className="space-y-3.5">
            <Skeleton className="h-5 w-36" />
            <div className="divide-y divide-border">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                >
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard className="space-y-3.5">
            <Skeleton className="h-5 w-36" />
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton className="h-3.5 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
              ))}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </DashboardLoadingSkeleton>
  );
}
