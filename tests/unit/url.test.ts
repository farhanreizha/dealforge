import { describe, expect, it } from "vitest";
import { safeHref } from "@/lib/url";

describe("Render-time URL Sanitizer (safeHref)", () => {
  it("allows trimmed http:// and https:// URLs", () => {
    expect(safeHref("https://youtu.be/demo123")).toBe(
      "https://youtu.be/demo123"
    );
    expect(safeHref("  http://example.com/draft.mp4  ")).toBe(
      "http://example.com/draft.mp4"
    );
  });

  it("rejects unsafe protocols, relative paths, blank strings, and nullish values", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("JAVASCRIPT:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeHref("vbscript:msgbox(1)")).toBeNull();
    expect(safeHref("ftp://files.example/a.zip")).toBeNull();
    expect(safeHref("/relative/path")).toBeNull();
    expect(safeHref("not a url")).toBeNull();
    expect(safeHref("   ")).toBeNull();
    expect(safeHref(null)).toBeNull();
    expect(safeHref(undefined)).toBeNull();
  });
});
