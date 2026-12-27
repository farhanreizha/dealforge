"use client";

import { useState } from "react";
import { Check, Copy, Printer } from "lucide-react";

interface VerifyDocumentActionsProps {
  verifyHash: string;
  docNumber: string;
}

export function VerifyDocumentActions({
  verifyHash,
  docNumber,
}: VerifyDocumentActionsProps) {
  const [copiedField, setCopiedField] = useState<"hash" | "number" | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState("");

  async function handleCopy(value: string, field: "hash" | "number", label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setStatusMessage(`${label} copied to clipboard.`);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 2000);
    } catch {
      setStatusMessage(`Unable to copy ${label.toLowerCase()} automatically.`);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button
        type="button"
        onClick={() => handleCopy(verifyHash, "hash", "Verification hash")}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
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
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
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
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
      >
        <Printer className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
        Print receipt
      </button>

      <span className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </span>
    </div>
  );
}
