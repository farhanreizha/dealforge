import { z } from "zod";

export const httpUrlSchema = z
  .string()
  .trim()
  .pipe(z.url({ message: "Please enter a valid URL" }))
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must use http:// or https:// protocol" }
  );

/**
 * Validates a real calendar ISO date string (`YYYY-MM-DD`), rejecting impossible
 * dates such as `2026-02-31` as well as malformed formats.
 */
export function isoDateSchema(
  message = "Date must use a valid YYYY-MM-DD calendar format"
) {
  return z.string().trim().pipe(z.iso.date({ message }));
}
