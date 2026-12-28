import { cn } from "@/lib/utils";

export type AlertTone = "danger" | "warning" | "verified" | "accent" | "neutral";

const TONE_CLASSES: Record<AlertTone, string> = {
  danger: "border-danger-border bg-danger-soft text-danger",
  warning: "border-warning-border bg-warning-soft text-warning",
  verified: "border-verified-border bg-verified-soft text-verified",
  accent: "border-accent/25 bg-accent-soft text-accent",
  neutral: "border-border bg-surface-subtle text-ink-secondary",
};

export interface AlertBannerProps {
  id?: string;
  tone?: AlertTone;
  children: React.ReactNode;
  className?: string;
}

export function AlertBanner({
  id,
  tone = "neutral",
  children,
  className,
}: AlertBannerProps) {
  const role = tone === "danger" ? "alert" : "status";
  return (
    <div
      id={id}
      role={role}
      className={cn(
        "rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </div>
  );
}
