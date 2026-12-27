import crypto from "crypto";
import type { DocumentType } from "@/server/db/schema";

export function generateDocumentNumber(
  docType: DocumentType,
  sequence: number,
  date = new Date()
): string {
  const prefix = docType === "mou" ? "MOU" : "INV";
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const seq = String(Math.max(1, Math.floor(sequence))).padStart(4, "0");
  return `${prefix}/DF/${year}/${month}/${seq}`;
}

export function generateDealCode(sequence: number, date = new Date()): string {
  const year = date.getUTCFullYear();
  const seq = String(Math.max(1, Math.floor(sequence))).padStart(3, "0");
  return `DF-${year}-${seq}`;
}

export function generateVerifyHash(docType: DocumentType): string {
  const prefix = docType === "mou" ? "mou" : "inv";
  const hex = crypto.randomBytes(4).toString("hex");
  return `df-${prefix}-${hex}`;
}
