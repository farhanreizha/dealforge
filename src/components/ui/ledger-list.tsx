import { cn } from "@/lib/utils";

export type LedgerTone = "default" | "verified" | "danger" | "warning";

export interface LedgerRow {
  label: React.ReactNode;
  value: React.ReactNode;
  tone?: LedgerTone;
  emphasis?: boolean;
  dividerTop?: boolean;
}

export interface LedgerListProps {
  rows: LedgerRow[];
  className?: string;
}

const VALUE_TONE_CLASSES: Record<LedgerTone, string> = {
  default: "text-ink",
  verified: "text-verified",
  danger: "text-danger",
  warning: "text-warning",
};

export function LedgerList({ rows, className }: LedgerListProps) {
  return (
    <dl className={cn("space-y-2.5 text-xs", className)}>
      {rows.map((row, index) => (
        <div
          key={index}
          className={cn(
            "flex items-baseline justify-between gap-3",
            row.dividerTop && "border-t border-border pt-2.5",
            row.emphasis && "text-sm font-bold"
          )}
        >
          <dt
            className={cn(
              "min-w-0",
              row.emphasis ? "text-ink" : "text-ink-muted"
            )}
          >
            {row.label}
          </dt>
          <dd
            className={cn(
              "shrink-0 font-mono tabular-nums",
              row.emphasis ? "font-bold" : "font-semibold",
              VALUE_TONE_CLASSES[row.tone ?? "default"]
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
