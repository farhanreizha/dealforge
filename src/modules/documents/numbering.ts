import crypto from "crypto";
import type { DocumentType } from "@/server/db/schema";

export function getDocumentNumberPrefix(
  docType: DocumentType,
  date = new Date()
): string {
  const prefix = docType === "mou" ? "MOU" : "INV";
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${prefix}/DF/${year}/${month}/`;
}

export function generateDocumentNumber(
  docType: DocumentType,
  sequence: number,
  date = new Date()
): string {
  const seq = String(Math.max(1, Math.floor(sequence))).padStart(4, "0");
  return `${getDocumentNumberPrefix(docType, date)}${seq}`;
}

export function getDealCodePrefix(date = new Date()): string {
  const year = date.getUTCFullYear();
  return `DF-${year}-`;
}

export function generateDealCode(sequence: number, date = new Date()): string {
  const seq = String(Math.max(1, Math.floor(sequence))).padStart(3, "0");
  return `${getDealCodePrefix(date)}${seq}`;
}

/**
 * Extracts the trailing numeric sequence from a deal code (`DF-2026-004`)
 * or document number (`MOU/DF/2026/08/0003`), returning 0 if not numeric.
 */
export function extractTrailingSequence(identifier: string): number {
  const match = /(?:^|[-/])(\d+)$/.exec(identifier.trim());
  if (!match) return 0;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Computes `max(sequence) + 1` across existing identifiers so deleting rows
 * never causes `COUNT(*) + 1` collisions.
 */
export function computeNextSequence(
  existingIdentifiers: readonly string[]
): number {
  let maxSeq = 0;
  for (const identifier of existingIdentifiers) {
    const seq = extractTrailingSequence(identifier);
    if (seq > maxSeq) maxSeq = seq;
  }
  return maxSeq + 1;
}

export function generateVerifyHash(docType: DocumentType): string {
  const prefix = docType === "mou" ? "mou" : "inv";
  const hex = crypto.randomBytes(4).toString("hex");
  return `df-${prefix}-${hex}`;
}

/**
 * Extracts any SQLite UNIQUE constraint diagnostic from an error or its `.cause` chain.
 */
export function getUniqueConstraintMessage(err: unknown): string | null {
  let current: unknown = err;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (typeof current === "object" && current !== null) {
      const record = current as {
        code?: unknown;
        message?: unknown;
        cause?: unknown;
      };
      const message =
        typeof record.message === "string" ? record.message : "";
      const code = typeof record.code === "string" ? record.code : "";
      if (
        code === "SQLITE_CONSTRAINT_UNIQUE" ||
        message.includes("UNIQUE constraint failed")
      ) {
        return message || code;
      }
      current = record.cause;
    } else {
      break;
    }
  }
  return null;
}
