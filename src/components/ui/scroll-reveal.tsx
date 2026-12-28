"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type RevealElement = "div" | "section" | "article" | "li";

export interface ScrollRevealProps {
  children: React.ReactNode;
  as?: RevealElement;
  delayMs?: number;
  className?: string;
}

/**
 * Progressive-enhancement scroll reveal wrapper.
 * Renders visibly on the server and for elements already in view on load;
 * gently reveals below-the-fold elements once when scrolled into view.
 */
export function ScrollReveal({
  children,
  as: Tag = "div",
  delayMs = 0,
  className,
}: ScrollRevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setState("visible");
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      setState("visible");
      return;
    }

    setState("hidden");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState("visible");
            observer.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -32px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style =
    delayMs > 0
      ? ({ "--df-reveal-delay": `${delayMs}ms` } as React.CSSProperties)
      : undefined;

  return (
    <Tag
      ref={ref as never}
      data-reveal={state === "idle" ? undefined : state}
      style={style}
      className={cn("df-reveal", className)}
    >
      {children}
    </Tag>
  );
}
