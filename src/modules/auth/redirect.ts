import type { UserRole } from "@/server/db/schema";

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  creator: "/creator",
  campaign_manager: "/manager",
  brand_admin: "/brand",
  finance: "/finance",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  creator: "Creator",
  campaign_manager: "Campaign Manager",
  brand_admin: "Brand Admin",
  finance: "Finance",
};

export const ROLE_ROUTE_MAP: Record<string, readonly UserRole[]> = {
  "/creator": ["creator"],
  "/manager": ["campaign_manager"],
  "/brand": ["brand_admin"],
  "/finance": ["finance"],
  "/deals": ["creator", "campaign_manager", "brand_admin", "finance"],
};

/** Runtime type guard for `UserRole` that stays client-safe (no Drizzle import). */
export function isValidUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && Object.hasOwn(ROLE_HOME_PATH, value);
}

/**
 * Returns the roles permitted to access `pathname`, or `null` if the path
 * is not governed by role-based route protection.
 */
export function getAllowedRolesForPath(
  pathname: string
): readonly UserRole[] | null {
  const matchedPrefix = Object.keys(ROLE_ROUTE_MAP).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  return matchedPrefix ? ROLE_ROUTE_MAP[matchedPrefix] : null;
}

/**
 * Validates a user-supplied post-login redirect target so only safe,
 * same-origin relative paths (never protocol-relative or `/login` loops) pass.
 */
export function sanitizeNextPath(
  rawNext: string | null | undefined
): string | null {
  if (!rawNext) return null;
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (/[\r\n\t]/.test(trimmed)) return null;

  const pathname = trimmed.split("?")[0].split("#")[0];
  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return null;
  }
  if (pathname.startsWith("/api/")) {
    return null;
  }
  return trimmed;
}

/**
 * Resolves the post-authentication destination for `role`.
 * Honors a safe `next` path if the role is allowed to access it;
 * otherwise falls back to the role's home dashboard.
 */
export function resolvePostAuthRedirect(
  role: UserRole,
  rawNext?: string | null
): string {
  const safeNext = sanitizeNextPath(rawNext);
  if (!safeNext) {
    return ROLE_HOME_PATH[role];
  }

  const pathname = safeNext.split("?")[0].split("#")[0];
  const allowedRoles = getAllowedRolesForPath(pathname);

  if (allowedRoles) {
    return allowedRoles.includes(role) ? safeNext : ROLE_HOME_PATH[role];
  }

  return safeNext;
}
