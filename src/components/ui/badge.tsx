import { cn } from "@/lib/utils";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "verified"
  | "warning"
  | "danger"
  | "ink";

export type BadgeSize = "sm" | "md";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border-border bg-surface-subtle text-ink-secondary",
  accent: "border-accent/25 bg-accent-soft text-accent",
  verified: "border-verified-border bg-verified-soft text-verified",
  warning: "border-warning-border bg-warning-soft text-warning",
  danger: "border-danger-border bg-danger-soft text-danger",
  ink: "border-band-ink bg-band-ink text-band-ink-foreground",
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "rounded-md px-2 py-0.5 text-[11px] font-semibold",
  md: "rounded-full px-2.5 py-0.5 text-xs font-medium",
};

export interface BadgeProps {
  tone?: BadgeTone;
  size?: BadgeSize;
  mono?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Badge({
  tone = "neutral",
  size = "md",
  mono = false,
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 border",
        TONE_CLASSES[tone],
        SIZE_CLASSES[size],
        mono && "font-mono tabular-nums",
        className
      )}
    >
      {children}
    </span>
  );
}
