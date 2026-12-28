import Link from "next/link";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  href?: string;
  className?: string;
  monogramClassName?: string;
  wordmarkClassName?: string;
}

export function BrandMark({
  href = "/",
  className,
  monogramClassName,
  wordmarkClassName,
}: BrandMarkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center gap-2.5 rounded-lg font-display font-bold text-ink",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg bg-band-ink font-display text-sm font-bold text-band-ink-foreground",
          monogramClassName
        )}
      >
        DF
      </span>
      <span className={cn("font-display text-base tracking-tight", wordmarkClassName)}>
        DealForge
      </span>
    </Link>
  );
}
