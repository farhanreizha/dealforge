import { cn } from "@/lib/utils";

export type ProgressTone = "accent" | "verified" | "warning" | "danger";

const BAR_TONE_CLASSES: Record<ProgressTone, string> = {
  accent: "bg-accent",
  verified: "bg-verified",
  warning: "bg-warning",
  danger: "bg-danger",
};

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  valueLabel?: string;
  tone?: ProgressTone;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  valueLabel,
  tone = "accent",
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const pct = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cn("space-y-1.5", className)}>
      {(label || valueLabel) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label && (
            <span className="font-medium text-ink-secondary">{label}</span>
          )}
          {valueLabel && (
            <span className="font-mono font-semibold tabular-nums text-ink">
              {valueLabel}
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? "Progress"}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-200 ease-out motion-reduce:transition-none",
            BAR_TONE_CLASSES[tone]
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
