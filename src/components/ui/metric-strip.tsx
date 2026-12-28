import { cn } from "@/lib/utils";

export interface MetricStripItem {
  label: string;
  value: React.ReactNode;
  hint?: string;
}

export interface MetricStripProps {
  items: MetricStripItem[];
  columns?: 2 | 3 | 4;
  className?: string;
}

const COLUMN_CLASSES: Record<NonNullable<MetricStripProps["columns"]>, string> = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
};

export function MetricStrip({
  items,
  columns = 3,
  className,
}: MetricStripProps) {
  return (
    <dl
      className={cn(
        "grid divide-x divide-border overflow-hidden rounded-xl border border-border bg-surface",
        COLUMN_CLASSES[columns],
        className
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="px-3 py-2.5 text-center">
          <dd className="font-mono text-sm font-bold tabular-nums text-ink sm:text-base">
            {item.value}
          </dd>
          <dt className="mt-0.5 text-[11px] font-medium text-ink-muted">
            {item.label}
          </dt>
          {item.hint && (
            <p className="mt-0.5 text-[10px] text-ink-muted">{item.hint}</p>
          )}
        </div>
      ))}
    </dl>
  );
}
