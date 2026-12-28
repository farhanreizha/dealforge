import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type SkeletonTone = "paper" | "ink";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  tone?: SkeletonTone;
}

export function Skeleton({
  tone = "paper",
  className,
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-lg",
        tone === "ink" ? "df-skeleton-ink" : "df-skeleton",
        className
      )}
      {...props}
    />
  );
}
