import { cn } from "@/lib/utils";

export interface FilterPillProps {
  active: boolean;
  count?: number;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}

export function FilterPill({
  active,
  count,
  onClick,
  className,
  children,
}: FilterPillProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition sm:min-h-9",
        active
          ? "border-accent bg-accent text-accent-foreground"
          : "border-border bg-surface-elevated text-ink-secondary hover:border-border-strong hover:text-ink",
        className
      )}
    >
      <span>{children}</span>
      {count !== undefined && (
        <span
          className={cn(
            "font-mono text-xs tabular-nums",
            active ? "text-accent-foreground/85" : "text-ink-muted"
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
