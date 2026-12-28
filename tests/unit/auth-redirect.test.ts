import { describe, expect, it } from "vitest";
import {
  getAllowedRolesForPath,
  isValidUserRole,
  ROLE_HOME_PATH,
  ROLE_LABELS,
  resolvePostAuthRedirect,
  sanitizeNextPath,
} from "@/modules/auth/redirect";
import { USER_ROLES } from "@/server/db/schema";

describe("Role Policy & Route Metadata", () => {
  it("defines home paths and human labels for every canonical UserRole", () => {
    for (const role of USER_ROLES) {
      expect(ROLE_HOME_PATH[role]).toMatch(/^\/[a-z]+$/);
      expect(ROLE_LABELS[role].length).toBeGreaterThan(0);
      expect(isValidUserRole(role)).toBe(true);
    }
  });

  it("rejects unknown, non-string, and Object.prototype role values", () => {
    expect(isValidUserRole("superadmin")).toBe(false);
    expect(isValidUserRole("toString")).toBe(false);
    expect(isValidUserRole("__proto__")).toBe(false);
    expect(isValidUserRole("")).toBe(false);
    expect(isValidUserRole(null)).toBe(false);
    expect(isValidUserRole(42)).toBe(false);
  });

  it("matches governed role route prefixes without false-positive sibling paths", () => {
    expect(getAllowedRolesForPath("/creator")).toEqual(["creator"]);
    expect(getAllowedRolesForPath("/creator/settings")).toEqual(["creator"]);
    expect(getAllowedRolesForPath("/deals/deal_1")).toEqual([
      "creator",
      "campaign_manager",
      "brand_admin",
      "finance",
    ]);
    expect(getAllowedRolesForPath("/creators")).toBeNull();
    expect(getAllowedRolesForPath("/verify/df-mou-123")).toBeNull();
    expect(getAllowedRolesForPath("/")).toBeNull();
  });
});

describe("Post-Auth Redirect Sanitization", () => {
  it("accepts safe relative internal paths with query strings", () => {
    expect(sanitizeNextPath("/deals/deal_1")).toBe("/deals/deal_1");
    expect(sanitizeNextPath("/finance?tab=payouts")).toBe(
      "/finance?tab=payouts"
    );
  });

  it("rejects external URLs, protocol-relative URLs, /login loops, and /api paths", () => {
    expect(sanitizeNextPath("https://evil.example/phish")).toBeNull();
    expect(sanitizeNextPath("//evil.example/phish")).toBeNull();
    expect(sanitizeNextPath("/\\evil.example")).toBeNull();
    expect(sanitizeNextPath("/login")).toBeNull();
    expect(sanitizeNextPath("/login?next=/creator")).toBeNull();
    expect(sanitizeNextPath("/api/auth/logout")).toBeNull();
    expect(sanitizeNextPath("/deals/1\r\nSet-Cookie: x=1")).toBeNull();
    expect(sanitizeNextPath("")).toBeNull();
    expect(sanitizeNextPath(null)).toBeNull();
  });

  it("preserves permitted deep links and falls back to role home for unauthorized routes", () => {
    expect(resolvePostAuthRedirect("finance", "/deals/deal_2")).toBe(
      "/deals/deal_2"
    );
    expect(resolvePostAuthRedirect("finance", "/finance")).toBe("/finance");
    expect(resolvePostAuthRedirect("creator", "/finance")).toBe("/creator");
    expect(resolvePostAuthRedirect("brand_admin", "/manager")).toBe("/brand");
    expect(resolvePostAuthRedirect("campaign_manager", "//evil.com")).toBe(
      "/manager"
    );
  });
});
