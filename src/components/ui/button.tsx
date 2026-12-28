import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ink"
  | "verified"
  | "warning"
  | "danger"
  | "ghost";

export type ButtonSize = "sm" | "md" | "icon" | "icon-sm";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-foreground shadow-sm hover:bg-accent-hover",
  secondary:
    "border border-border bg-surface-elevated text-ink-secondary hover:border-border-strong hover:text-ink",
  ink: "bg-band-ink text-band-ink-foreground shadow-sm hover:opacity-90",
  verified: "bg-verified text-white shadow-sm hover:opacity-90",
  warning: "bg-warning text-white shadow-sm hover:opacity-90",
  danger: "bg-danger text-white shadow-sm hover:opacity-90",
  ghost:
    "text-ink-secondary hover:bg-surface-subtle hover:text-ink",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-11 rounded-lg px-3 py-1.5 text-xs sm:min-h-9",
  md: "min-h-11 rounded-xl px-4 py-2 text-xs sm:text-sm",
  icon: "min-h-11 min-w-11 rounded-xl p-2",
  "icon-sm": "min-h-11 min-w-11 rounded-lg p-1.5 sm:min-h-9 sm:min-w-9",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-1.5 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className
  );
}

export interface ButtonProps extends ComponentPropsWithRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: string;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  loadingText,
  disabled,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
