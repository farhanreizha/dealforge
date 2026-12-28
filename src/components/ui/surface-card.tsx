import { cn } from "@/lib/utils";

export function SurfaceCard({
  children,
  className,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "rounded-2xl border border-border bg-surface-elevated p-5",
        className
      )}
    >
      {children}
    </section>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3",
        className
      )}
    >
      <div className="min-w-0">
        <h2 className="font-display text-base font-bold tracking-tight text-ink sm:text-lg">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-pretty text-ink-muted">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "default" | "verified" | "accent" | "warning";
  className?: string;
}) {
  const toneClasses: Record<typeof tone, string> = {
    default: "border-border bg-surface-elevated",
    verified: "border-verified-border bg-verified-soft/70",
    accent: "border-accent/25 bg-accent-soft/70",
    warning: "border-warning-border bg-warning-soft/70",
  };

  return (
    <div className={cn("rounded-2xl border p-5", toneClasses[tone], className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-ink-secondary">{label}</p>
        {icon && <span className="shrink-0">{icon}</span>}
      </div>
      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink sm:text-3xl">
        {value}
      </p>
      {hint && <div className="mt-1 text-xs text-ink-muted">{hint}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center",
        className
      )}
    >
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-xs text-pretty text-ink-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
