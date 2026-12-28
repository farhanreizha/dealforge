/**
 * Defense-in-depth URL sanitizer for render-time `<a href>` attributes.
 * Permits only absolute `http://` and `https://` URLs; rejects `javascript:`,
 * `data:`, `vbscript:`, relative paths, and malformed strings.
 */
export function safeHref(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}
