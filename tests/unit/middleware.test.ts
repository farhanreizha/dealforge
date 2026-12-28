import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  type SessionUser,
} from "@/server/auth/token";

const TEST_SECRET = "middleware-test-secret-32-chars-min";

const CREATOR_USER: SessionUser = {
  id: "usr_creator_1",
  name: "Raka Pratama",
  email: "creator@dealforge.dev",
  role: "creator",
  organization: "RakaTech Studio",
};

const FINANCE_USER: SessionUser = {
  id: "usr_finance_1",
  name: "Budi Santoso",
  email: "finance@dealforge.dev",
  role: "finance",
  organization: "NovaGear Finance",
};

function makeRequest(pathWithQuery: string, cookieValue?: string): NextRequest {
  const headers = new Headers();
  if (cookieValue !== undefined) {
    headers.set("cookie", `${SESSION_COOKIE_NAME}=${cookieValue}`);
  }
  return new NextRequest(`http://localhost:3000${pathWithQuery}`, { headers });
}

describe("Edge RBAC Middleware", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("passes through non-protected public routes without a cookie", async () => {
    const res = await middleware(makeRequest("/verify/df-mou-9f81a2c4"));
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("redirects unauthenticated requests on protected routes to /login preserving ?next=", async () => {
    const res = await middleware(makeRequest("/deals/deal_1?tab=notes"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fdeals%2Fdeal_1%3Ftab%3Dnotes"
    );
  });

  it("redirects invalid session tokens to /login and clears the session cookie", async () => {
    vi.stubEnv("AUTH_SECRET", TEST_SECRET);

    const res = await middleware(makeRequest("/finance", "corrupt.jwt.value"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Ffinance"
    );
    expect(res.cookies.get(SESSION_COOKIE_NAME)?.value).toBe("");
  });

  it("redirects authenticated users visiting another role's workspace to their own home path", async () => {
    vi.stubEnv("AUTH_SECRET", TEST_SECRET);
    const creatorToken = await signSessionToken(CREATOR_USER);

    const res = await middleware(makeRequest("/finance", creatorToken));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/creator");
  });

  it("allows authorized users into their own dashboard and into shared /deals routes", async () => {
    vi.stubEnv("AUTH_SECRET", TEST_SECRET);
    const financeToken = await signSessionToken(FINANCE_USER);

    const financeHomeRes = await middleware(makeRequest("/finance", financeToken));
    expect(financeHomeRes.status).toBe(200);
    expect(financeHomeRes.headers.get("location")).toBeNull();

    const dealRoomRes = await middleware(
      makeRequest("/deals/deal_2", financeToken)
    );
    expect(dealRoomRes.status).toBe(200);
    expect(dealRoomRes.headers.get("location")).toBeNull();
  });
});
