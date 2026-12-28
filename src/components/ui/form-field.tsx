import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

const BASE_CONTROL_CLASS =
  "w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink transition placeholder:text-ink-muted focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60";

const ERROR_CONTROL_CLASS = "border-danger focus:border-danger";

export interface FormFieldProps {
  id: string;
  label: string;
  labelRight?: React.ReactNode;
  required?: boolean;
  hint?: string;
  error?: string | null;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  labelRight,
  required = false,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className={cn("space-y-1.5", className)}>
      {labelRight ? (
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={id}
            className="block text-xs font-semibold text-ink-secondary"
          >
            {label}
            {required && (
              <span aria-hidden="true" className="ml-0.5 text-danger">
                *
              </span>
            )}
          </label>
          {labelRight}
        </div>
      ) : (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-ink-secondary"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {hint && !error && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export interface InputProps extends ComponentPropsWithRef<"input"> {
  hasError?: boolean;
}

export function Input({ hasError, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={cn(
        BASE_CONTROL_CLASS,
        hasError && ERROR_CONTROL_CLASS,
        className
      )}
      {...props}
    />
  );
}

export interface TextareaProps extends ComponentPropsWithRef<"textarea"> {
  hasError?: boolean;
}

export function Textarea({ hasError, className, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={hasError || undefined}
      className={cn(
        BASE_CONTROL_CLASS,
        hasError && ERROR_CONTROL_CLASS,
        className
      )}
      {...props}
    />
  );
}

export interface SelectProps extends ComponentPropsWithRef<"select"> {
  hasError?: boolean;
}

export function Select({ hasError, className, ...props }: SelectProps) {
  return (
    <select
      aria-invalid={hasError || undefined}
      className={cn(
        BASE_CONTROL_CLASS,
        hasError && ERROR_CONTROL_CLASS,
        className
      )}
      {...props}
    />
  );
}
