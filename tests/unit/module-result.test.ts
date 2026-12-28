import { afterEach, describe, expect, it, vi } from "vitest";
import { calculatePayout } from "@/modules/finance";
import {
  fail,
  generateEntityId,
  httpUrlSchema,
  isoDateSchema,
  ok,
  type ModuleErrorCode,
} from "@/modules/shared";
import {
  binaryResultToResponse,
  moduleResultToResponse,
  parseOptionalJsonBody,
  resolvePublicAppBaseUrl,
  sanitizeDownloadFilename,
} from "@/server/http/module-result";

describe("HTTP Module Result Adapter (module-result.ts)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("serializes ok results with default 200 or custom 201 status", async () => {
    const res200 = moduleResultToResponse(ok({ id: "deal_1" }));
    expect(res200.status).toBe(200);
    expect(await res200.json()).toEqual({ id: "deal_1" });

    const res201 = moduleResultToResponse(ok({ id: "deal_2" }), 201);
    expect(res201.status).toBe(201);
    expect(await res201.json()).toEqual({ id: "deal_2" });
  });

  it("maps every ModuleErrorCode to its HTTP status and includes details only when provided", async () => {
    const cases: Array<[ModuleErrorCode, number]> = [
      ["UNAUTHORIZED", 401],
      ["VALIDATION_ERROR", 400],
      ["FORBIDDEN", 403],
      ["NOT_FOUND", 404],
      ["CONFLICT", 409],
    ];

    for (const [code, expectedStatus] of cases) {
      const res = moduleResultToResponse(fail(code, `msg-${code}`));
      expect(res.status).toBe(expectedStatus);
      expect(await res.json()).toEqual({ error: `msg-${code}` });
    }

    const withDetails = moduleResultToResponse(
      fail("VALIDATION_ERROR", "Validation failed", { title: ["Too short"] })
    );
    expect(withDetails.status).toBe(400);
    expect(await withDetails.json()).toEqual({
      error: "Validation failed",
      details: { title: ["Too short"] },
    });
  });

  it("renders binaryResultToResponse with nosniff, no-store, and sanitized Content-Disposition", async () => {
    const errRes = binaryResultToResponse(fail("FORBIDDEN", "Denied"), {
      contentType: "application/pdf",
    });
    expect(errRes.status).toBe(403);
    expect(await errRes.json()).toEqual({ error: "Denied" });

    const payload = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    const okRes = binaryResultToResponse(
      ok({ buffer: payload, filename: 'report"\r\n/bad.pdf' }),
      { contentType: "application/pdf" }
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("Content-Type")).toBe("application/pdf");
    expect(okRes.headers.get("Cache-Control")).toBe("no-store");
    expect(okRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(okRes.headers.get("Content-Disposition")).toBe(
      'attachment; filename="report-bad.pdf"'
    );
    expect(new Uint8Array(await okRes.arrayBuffer())).toEqual(payload);
    expect(sanitizeDownloadFilename("   ")).toBe("download");
  });

  it("parses optional JSON bodies: empty -> {}, valid -> value, malformed -> null", async () => {
    const emptyReq = new Request("http://localhost/api/test", {
      method: "POST",
      body: "   ",
    });
    expect(await parseOptionalJsonBody(emptyReq)).toEqual({});

    const validReq = new Request("http://localhost/api/test", {
      method: "POST",
      body: JSON.stringify({ youtubeHandle: "@raka" }),
    });
    expect(await parseOptionalJsonBody(validReq)).toEqual({
      youtubeHandle: "@raka",
    });

    const malformedReq = new Request("http://localhost/api/test", {
      method: "POST",
      body: "{broken-json",
    });
    expect(await parseOptionalJsonBody(malformedReq)).toBeNull();
  });

  it("resolves public app base URL safely and requires NEXT_PUBLIC_APP_URL in production", () => {
    const req = new Request("http://internal-proxy:3000/api/documents/1/pdf");

    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(resolvePublicAppBaseUrl(req)).toBe("http://internal-proxy:3000");

    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://dealforge.app///");
    expect(resolvePublicAppBaseUrl(req)).toBe("https://dealforge.app");

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(() => resolvePublicAppBaseUrl(req)).toThrow(/NEXT_PUBLIC_APP_URL/);
  });
});

describe("Shared Domain Primitives", () => {
  it("validates real calendar ISO dates and rejects impossible dates", () => {
    const schema = isoDateSchema();
    expect(schema.safeParse("2026-02-28").success).toBe(true);
    expect(schema.safeParse("2024-02-29").success).toBe(true);
    expect(schema.safeParse("2026-02-29").success).toBe(false);
    expect(schema.safeParse("2026-02-31").success).toBe(false);
    expect(schema.safeParse("2026-13-01").success).toBe(false);
    expect(schema.safeParse("31-12-2026").success).toBe(false);
  });

  it("trims and enforces http/https protocols in httpUrlSchema", () => {
    const parsed = httpUrlSchema.safeParse("  https://youtu.be/demo123  ");
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toBe("https://youtu.be/demo123");
    }
    expect(httpUrlSchema.safeParse("ftp://example.com/file").success).toBe(false);
    expect(httpUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
  });

  it("generates distinct prefixed entity IDs and exports calculatePayout from Finance", () => {
    const a = generateEntityId("deal");
    const b = generateEntityId("deal");
    expect(a).toMatch(/^deal_[0-9a-f]{12}$/);
    expect(a).not.toBe(b);

    expect(calculatePayout(10_000_000)).toEqual({
      grossAmount: 10_000_000,
      taxAmount: 250_000,
      netAmount: 9_750_000,
    });
  });
});
