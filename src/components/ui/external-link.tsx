import { ExternalLink as ExternalLinkIcon } from "lucide-react";
import { safeHref } from "@/lib/url";
import { cn } from "@/lib/utils";

export interface ExternalLinkProps {
  href: string | null | undefined;
  children: React.ReactNode;
  className?: string;
  showIcon?: boolean;
  fallback?: React.ReactNode;
}

/**
 * Render-time safe external link atom. Validates `http://` / `https://` via
 * `safeHref` and enforces `target="_blank" rel="noopener noreferrer"`.
 */
export function ExternalLink({
  href,
  children,
  className,
  showIcon = true,
  fallback = null,
}: ExternalLinkProps) {
  const safe = safeHref(href);
  if (!safe) {
    return <>{fallback}</>;
  }

  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline",
        className
      )}
    >
      {children}
      {showIcon && (
        <ExternalLinkIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      )}
    </a>
  );
}
