import { describe, expect, it, vi } from "vitest";
import {
  ApiClientError,
  apiRequest,
  extractErrorMessage,
  extractFieldErrors,
} from "@/lib/client-api";

describe("Client API Seam (client-api.ts)", () => {
  it("sends JSON payloads with Content-Type and parses successful responses", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify({ ok: true, id: "cmp_1" }), { status: 201 })
    );

    const data = await apiRequest<{ ok: boolean; id: string }>(
      "/api/campaigns",
      {
        method: "POST",
        body: { title: "Launch" },
        fetchImpl,
      }
    );

    expect(data).toEqual({ ok: true, id: "cmp_1" });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("/api/campaigns");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
    expect(init?.body).toBe('{"title":"Launch"}');
  });

  it("throws ApiClientError with structured Zod field details on 4xx errors", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          error: "Validation failed",
          details: {
            title: ["Campaign title must be at least 4 characters"],
            endDate: ["End date must be on or after start date"],
          },
        }),
        { status: 400 }
      )
    );

    let caught: unknown;
    try {
      await apiRequest("/api/campaigns", { method: "POST", body: {}, fetchImpl });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiClientError);
    expect(extractErrorMessage(caught, "Fallback")).toBe(
      "Campaign title must be at least 4 characters"
    );
    expect(extractFieldErrors(caught)).toEqual({
      title: "Campaign title must be at least 4 characters",
      endDate: "End date must be on or after start date",
    });
  });

  it("handles non-JSON proxy error responses and network failures safely", async () => {
    const html502 = vi.fn<typeof fetch>(
      async () => new Response("<html>Bad Gateway</html>", { status: 502 })
    );
    await expect(
      apiRequest("/api/campaigns", { fetchImpl: html502 })
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 502,
      message: "Request failed (502).",
    });

    const offline = vi.fn<typeof fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(
      apiRequest("/api/campaigns", { fetchImpl: offline })
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 0,
      message: "Network error. Please check your connection and try again.",
    });

    expect(extractErrorMessage("weird", "Fallback msg")).toBe("Fallback msg");
    expect(extractFieldErrors(new Error("plain"))).toEqual({});
  });
});
