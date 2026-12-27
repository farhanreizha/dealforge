"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Printer } from "lucide-react";

interface VerifyDocumentActionsProps {
  verifyHash: string;
  docNumber: string;
}

async function copyTextToClipboard(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to legacy textarea copy fallback
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function VerifyDocumentActions({
  verifyHash,
  docNumber,
}: VerifyDocumentActionsProps) {
  const [copiedField, setCopiedField] = useState<"hash" | "number" | null>(
    null
  );
  const [copyError, setCopyError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  async function handleCopy(
    value: string,
    field: "hash" | "number",
    label: string
  ) {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopyError(null);
      setCopiedField(field);
      setStatusMessage(`${label} copied to clipboard.`);
      resetTimerRef.current = window.setTimeout(() => {
        setCopiedField(null);
        resetTimerRef.current = null;
      }, 2000);
    } else {
      setCopiedField(null);
      const message = `Could not copy ${label.toLowerCase()}. Select and copy it manually.`;
      setCopyError(message);
      setStatusMessage(message);
    }
  }

  return (
    <div className="flex flex-col gap-1.5 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleCopy(verifyHash, "hash", "Verification hash")}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle active:bg-surface-subtle"
        >
          {copiedField === "hash" ? (
            <Check className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          )}
          {copiedField === "hash" ? "Hash copied" : "Copy hash"}
        </button>

        <button
          type="button"
          onClick={() => handleCopy(docNumber, "number", "Document number")}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle active:bg-surface-subtle"
        >
          {copiedField === "number" ? (
            <Check className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          )}
          {copiedField === "number" ? "Number copied" : "Copy doc number"}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle active:bg-surface-subtle"
        >
          <Printer className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          Print receipt
        </button>
      </div>

      {copyError ? (
        <p className="text-xs font-medium text-warning" role="alert">
          {copyError}
        </p>
      ) : null}

      <span className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </span>
    </div>
  );
}
