import { cn } from "@/lib/utils";

export type TimelineTone =
  | "accent"
  | "verified"
  | "warning"
  | "danger"
  | "neutral";

export interface TimelineItem {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  tone?: TimelineTone;
}

export interface TimelineProps {
  items: TimelineItem[];
  className?: string;
}

const DOT_TONE_CLASSES: Record<TimelineTone, string> = {
  accent: "bg-accent",
  verified: "bg-verified",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-border-strong",
};

export function Timeline({ items, className }: TimelineProps) {
  return (
    <ol
      className={cn(
        "relative space-y-4 border-l border-border pl-5",
        className
      )}
    >
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            aria-hidden="true"
            className={cn(
              "absolute -left-6.25 top-[2.5px] h-2.5 w-2.5 rounded-full ring-4 ring-surface-elevated",
              DOT_TONE_CLASSES[item.tone ?? "accent"]
            )}
          />
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-ink">
              {item.title}
            </p>
            {item.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-pretty text-ink-secondary">
                {item.description}
              </p>
            )}
            {item.meta && (
              <p className="mt-1 text-xs text-ink-muted">{item.meta}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
