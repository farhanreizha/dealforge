import { AlertCircle, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type StepStatus =
  | "complete"
  | "current"
  | "upcoming"
  | "warning"
  | "danger";

export interface StepItem {
  id: string;
  label: string;
  status: StepStatus;
}

export interface StepperProps {
  steps: StepItem[];
  ariaLabel?: string;
  className?: string;
}

export function Stepper({
  steps,
  ariaLabel = "Workflow progress",
  className,
}: StepperProps) {
  return (
    <nav aria-label={ariaLabel} className={cn("w-full", className)}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          const isActive =
            step.status === "current" ||
            step.status === "warning" ||
            step.status === "danger";

          const dotClass =
            step.status === "complete"
              ? "border-verified bg-verified text-white"
              : step.status === "current"
                ? "border-accent bg-accent text-accent-foreground"
                : step.status === "warning"
                  ? "border-warning bg-warning text-white"
                  : step.status === "danger"
                    ? "border-danger bg-danger text-white"
                    : "border-border bg-surface text-ink-muted";

          const labelClass =
            step.status === "complete"
              ? "text-ink-secondary"
              : step.status === "current"
                ? "font-semibold text-accent"
                : step.status === "warning"
                  ? "font-semibold text-warning"
                  : step.status === "danger"
                    ? "font-semibold text-danger"
                    : "text-ink-muted";

          return (
            <li
              key={step.id}
              aria-current={isActive ? "step" : undefined}
              className="flex items-center gap-2"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-bold",
                  dotClass
                )}
              >
                {step.status === "complete" ? (
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                ) : step.status === "warning" ? (
                  <AlertCircle className="h-3 w-3" />
                ) : step.status === "danger" ? (
                  <X className="h-3 w-3" strokeWidth={2.5} />
                ) : (
                  index + 1
                )}
              </span>

              <span className={cn("text-xs whitespace-nowrap", labelClass)}>
                {step.label}
              </span>

              {!isLast && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "hidden h-px w-5 sm:inline-block",
                    step.status === "complete" ? "bg-verified/60" : "bg-border"
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
