import {
  DashboardLoadingSkeleton,
  Skeleton,
  SurfaceCard,
} from "@/components/ui";

export default function ManagerDashboardLoading() {
  return (
    <DashboardLoadingSkeleton label="Loading Campaign Manager review queue...">
      {/* 3 StatCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <SurfaceCard key={idx} className="space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-4 w-4 rounded-md" />
            </div>
            <Skeleton className="h-8 w-14" />
          </SurfaceCard>
        ))}
      </div>

      {/* All Deals & Review Status */}
      <SurfaceCard className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-60" />
          <Skeleton className="h-3.5 w-80 max-w-full" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-5 w-64 max-w-full" />
                <Skeleton className="h-3.5 w-52" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </SurfaceCard>

      {/* Deliverables needing action */}
      <SurfaceCard className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-3.5 w-72 max-w-full" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-28 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-5 w-64 max-w-full" />
              </div>
              <Skeleton className="h-9 w-28 rounded-xl" />
            </div>
          ))}
        </div>
      </SurfaceCard>
    </DashboardLoadingSkeleton>
  );
}
