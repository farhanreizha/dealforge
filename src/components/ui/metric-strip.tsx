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
        "grid divide-x divide-border border-t border-border pt-3.5",
        COLUMN_CLASSES[columns],
        className
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="px-2.5 text-center first:pl-0 last:pr-0">
          <dd className="font-mono text-base font-bold tabular-nums text-ink sm:text-lg">
            {item.value}
          </dd>
          <dt className="mt-0.5 text-xs font-medium text-ink-muted">
            {item.label}
          </dt>
          {item.hint && (
            <p className="mt-0.5 text-xs text-ink-muted">{item.hint}</p>
          )}
        </div>
      ))}
    </dl>
  );
}
