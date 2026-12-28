import crypto from "crypto";

/**
 * Generates a prefixed entity primary key with 48 bits of random hex entropy.
 */
export function generateEntityId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}
